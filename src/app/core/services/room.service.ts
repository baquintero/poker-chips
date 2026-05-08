import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { Room } from '../../models/room.model';
import { Player } from '../../models/player.model';
import { Hand, ROUND_ORDER, RoundName } from '../../models/hand.model';
import { Bet, BetAction } from '../../models/bet.model';

function genCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

@Injectable({ providedIn: 'root' })
export class RoomService {
  private supabase = inject(SupabaseService);
  private auth = inject(AuthService);

  // ---------- state ----------
  readonly room = signal<Room | null>(null);
  readonly players = signal<Player[]>([]);
  readonly currentHand = signal<Hand | null>(null);
  readonly bets = signal<Bet[]>([]);
  readonly currentTurnSeat = signal<number | null>(null);
  readonly loading = signal(false);

  readonly me = computed<Player | null>(() => {
    const uid = this.auth.userId();
    if (!uid) return null;
    return this.players().find((p) => p.user_id === uid) ?? null;
  });

  readonly isHost = computed(() => this.me()?.is_host ?? false);

  readonly sortedPlayers = computed(() =>
    [...this.players()].sort((a, b) => a.seat_number - b.seat_number)
  );

  readonly currentTurnPlayer = computed<Player | null>(() => {
    const seat = this.currentTurnSeat();
    if (seat == null) return null;
    return this.players().find((p) => p.seat_number === seat) ?? null;
  });

  /**
   * Pot = sum of all non-check/non-fold bets in the current hand.
   * Computed from `bets` so it never desyncs from a race on the
   * `hands.pot` counter (which we no longer mutate during play).
   */
  readonly currentPot = computed(() => {
    const handId = this.currentHand()?.id;
    if (!handId) return 0;
    return this.bets()
      .filter(
        (b) => b.hand_id === handId && b.action !== 'check' && b.action !== 'fold'
      )
      .reduce((acc, b) => acc + b.amount, 0);
  });

  /** Highest amount any active player has put in during the CURRENT round. */
  readonly currentMaxBet = computed(() => {
    const hand = this.currentHand();
    if (!hand) return 0;
    const totals = new Map<string, number>();
    for (const b of this.bets()) {
      if (b.hand_id !== hand.id) continue;
      if (b.round !== hand.current_round) continue;
      if (b.action === 'check' || b.action === 'fold') continue;
      totals.set(b.player_id, (totals.get(b.player_id) ?? 0) + b.amount);
    }
    return totals.size === 0 ? 0 : Math.max(...totals.values());
  });

  /** Player's contribution to the CURRENT round (resets each round). */
  contributionFor(playerId: string): number {
    const hand = this.currentHand();
    if (!hand) return 0;
    return this.bets()
      .filter((b) => b.hand_id === hand.id && b.player_id === playerId && b.round === hand.current_round)
      .reduce((acc, b) => acc + (b.action === 'fold' || b.action === 'check' ? 0 : b.amount), 0);
  }

  /** Folds persist across rounds in the same hand. */
  foldedIds(): Set<string> {
    const handId = this.currentHand()?.id;
    const set = new Set<string>();
    if (!handId) return set;
    for (const b of this.bets()) {
      if (b.hand_id === handId && b.action === 'fold') set.add(b.player_id);
    }
    return set;
  }

  /** Most recent action in the CURRENT round (so the UI clears between rounds). */
  lastActionFor(playerId: string): BetAction | null {
    const hand = this.currentHand();
    if (!hand) return null;
    // folds carry over visually
    if (this.foldedIds().has(playerId)) return 'fold';
    let last: Bet | null = null;
    for (const b of this.bets()) {
      if (b.hand_id !== hand.id || b.player_id !== playerId) continue;
      if (b.round !== hand.current_round) continue;
      if (!last || b.created_at > last.created_at) last = b;
    }
    return last?.action ?? null;
  }

  /** True when only one non-folded, non-eliminated player remains. */
  readonly soloWinner = computed<Player | null>(() => {
    const hand = this.currentHand();
    if (!hand || hand.status !== 'active') return null;
    const folded = this.foldedIds();
    const standing = this.players().filter((p) => !p.is_eliminated && !folded.has(p.id));
    return standing.length === 1 ? standing[0] : null;
  });

  // ---------- mutations ----------

  async createRoom(opts: {
    name: string;
    initial_chips: number;
    allow_rebuy: boolean;
    host_display_name: string;
  }): Promise<Room> {
    const uid = await this.auth.ensureSession();
    let lastErr: any = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = genCode();
      const { data, error } = await this.supabase.client
        .from('rooms')
        .insert({
          code,
          host_id: uid,
          name: opts.name,
          initial_chips: opts.initial_chips,
          allow_rebuy: opts.allow_rebuy,
          status: 'waiting',
        })
        .select()
        .single();
      if (error) {
        lastErr = error;
        if (error.code === '23505') continue; // unique violation on code
        throw error;
      }
      const room = data as Room;
      await this.joinExistingRoom(room, opts.host_display_name, true);
      return room;
    }
    throw lastErr ?? new Error('Could not generate unique room code');
  }

  async joinByCode(code: string, displayName: string): Promise<Room> {
    await this.auth.ensureSession();
    const { data, error } = await this.supabase.client
      .from('rooms')
      .select('*')
      .eq('code', code)
      .single();
    if (error || !data) throw error ?? new Error('Sala no encontrada');
    const room = data as Room;
    if (room.status === 'ended') throw new Error('Esta sala ya terminó');
    await this.joinExistingRoom(room, displayName, false);
    return room;
  }

  private async joinExistingRoom(room: Room, displayName: string, asHost: boolean) {
    const uid = await this.auth.ensureSession();
    // existing player?
    const { data: existing } = await this.supabase.client
      .from('players')
      .select('*')
      .eq('room_id', room.id)
      .eq('user_id', uid)
      .maybeSingle();
    if (existing) return existing as Player;

    // pick next seat
    const { data: seatRows } = await this.supabase.client
      .from('players')
      .select('seat_number')
      .eq('room_id', room.id)
      .order('seat_number', { ascending: false })
      .limit(1);
    const nextSeat = (seatRows?.[0]?.seat_number ?? -1) + 1;

    const { data, error } = await this.supabase.client
      .from('players')
      .insert({
        room_id: room.id,
        user_id: uid,
        display_name: displayName,
        chips: room.initial_chips,
        seat_number: nextSeat,
        is_host: asHost,
        is_eliminated: false,
      })
      .select()
      .single();
    if (error) throw error;
    return data as Player;
  }

  async loadRoom(roomId: string): Promise<void> {
    this.loading.set(true);
    try {
      const [{ data: room }, { data: players }, { data: hand }] = await Promise.all([
        this.supabase.client.from('rooms').select('*').eq('id', roomId).single(),
        this.supabase.client.from('players').select('*').eq('room_id', roomId),
        this.supabase.client
          .from('hands')
          .select('*')
          .eq('room_id', roomId)
          .eq('status', 'active')
          .order('hand_number', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      this.room.set((room as Room) ?? null);
      this.players.set((players as Player[]) ?? []);
      this.currentHand.set((hand as Hand) ?? null);
      if (hand) {
        const { data: bets } = await this.supabase.client
          .from('bets')
          .select('*')
          .eq('hand_id', (hand as Hand).id);
        this.bets.set((bets as Bet[]) ?? []);
        this.recomputeTurn();
      } else {
        this.bets.set([]);
        this.currentTurnSeat.set(null);
      }
    } finally {
      this.loading.set(false);
    }
  }

  async startGame(): Promise<void> {
    const r = this.room();
    if (!r) throw new Error('No room');
    const { error } = await this.supabase.client
      .from('rooms')
      .update({ status: 'playing' })
      .eq('id', r.id);
    if (error) throw error;
    await this.openNewHand();
  }

  async endSession(): Promise<void> {
    const r = this.room();
    if (!r) return;
    const hand = this.currentHand();
    if (hand && hand.status === 'active') {
      await this.supabase.client
        .from('hands')
        .update({ status: 'completed', ended_at: new Date().toISOString() })
        .eq('id', hand.id);
    }
    const { error } = await this.supabase.client
      .from('rooms')
      .update({ status: 'ended' })
      .eq('id', r.id);
    if (error) throw error;
  }

  async openNewHand(): Promise<Hand> {
    const r = this.room();
    if (!r) throw new Error('No room');
    const { data: prev } = await this.supabase.client
      .from('hands')
      .select('hand_number')
      .eq('room_id', r.id)
      .order('hand_number', { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextNum = ((prev?.hand_number as number | undefined) ?? 0) + 1;
    const { data, error } = await this.supabase.client
      .from('hands')
      .insert({
        room_id: r.id,
        hand_number: nextNum,
        pot: 0,
        status: 'active',
        current_round: 'preflop',
      })
      .select()
      .single();
    if (error) throw error;
    this.currentHand.set(data as Hand);
    this.bets.set([]);
    this.recomputeTurn();
    return data as Hand;
  }

  /**
   * Advances the betting round (preflop → flop → turn → river).
   * Pot stays accumulated; per-round contributions reset because all
   * computeds filter by `current_round`.
   */
  async closeRound(): Promise<void> {
    const hand = this.currentHand();
    if (!hand || hand.status !== 'active') return;
    const idx = ROUND_ORDER.indexOf(hand.current_round);
    if (idx < 0 || idx >= ROUND_ORDER.length - 1) return; // already at river
    const next = ROUND_ORDER[idx + 1];

    const prev = hand;
    this.currentHand.set({ ...hand, current_round: next });
    this.recomputeTurn();
    try {
      const { error } = await this.supabase.client
        .from('hands')
        .update({ current_round: next })
        .eq('id', hand.id);
      if (error) throw error;
    } catch (e) {
      this.currentHand.set(prev);
      this.recomputeTurn();
      throw e;
    }
  }

  /**
   * Submits an action for the local player.
   * Optimistic update: bet is appended locally, room/player chip totals updated;
   * on server error we roll back.
   */
  async submitAction(action: BetAction, amount: number): Promise<void> {
    const me = this.me();
    const hand = this.currentHand();
    if (!me || !hand) throw new Error('No hand active');
    if (hand.status !== 'active') throw new Error('Hand not active');
    if (this.currentTurnSeat() !== me.seat_number) throw new Error('No es tu turno');
    if (me.is_eliminated) throw new Error('Estás eliminado');

    const myContrib = this.contributionFor(me.id);
    const maxBet = this.currentMaxBet();

    let chipDelta = 0;
    let amt = 0;
    switch (action) {
      case 'check':
        if (myContrib < maxBet) throw new Error('No puedes check, hay apuesta pendiente');
        amt = 0;
        break;
      case 'fold':
        amt = 0;
        break;
      case 'call':
        amt = maxBet - myContrib;
        if (amt <= 0) throw new Error('Nada que igualar — usa Check');
        if (amt > me.chips) amt = me.chips; // all-in by call
        chipDelta = -amt;
        break;
      case 'bet':
        if (maxBet > 0) throw new Error('Ya hay una apuesta — usa Raise o Call');
        if (amount <= 0) throw new Error('Cantidad inválida');
        if (amount > me.chips) throw new Error('No tienes suficientes fichas');
        amt = amount;
        chipDelta = -amt;
        break;
      case 'raise':
        if (amount <= maxBet) throw new Error('Raise debe superar la apuesta actual');
        amt = amount - myContrib;
        if (amt > me.chips) throw new Error('No tienes suficientes fichas');
        chipDelta = -amt;
        break;
    }

    // ---- optimistic snapshot ----
    const prevBets = this.bets();
    const prevPlayers = this.players();
    const tempId = 'tmp-' + Math.random().toString(36).slice(2);

    if (chipDelta !== 0) {
      this.players.set(
        prevPlayers.map((p) => (p.id === me.id ? { ...p, chips: p.chips + chipDelta } : p))
      );
    }
    // Note: we do NOT mutate hand.pot here. Pot is derived from `bets` via
    // `currentPot()` so concurrent bets can't race-overwrite each other.
    this.bets.set([
      ...prevBets,
      {
        id: tempId,
        hand_id: hand.id,
        player_id: me.id,
        amount: amt,
        action,
        round: hand.current_round,
        created_at: new Date().toISOString(),
      },
    ]);
    this.advanceTurn();

    try {
      const { error: betErr } = await this.supabase.client.from('bets').insert({
        hand_id: hand.id,
        player_id: me.id,
        amount: amt,
        action,
        round: hand.current_round,
      });
      if (betErr) throw betErr;

      if (chipDelta !== 0) {
        const { error: pErr } = await this.supabase.client
          .from('players')
          .update({ chips: me.chips + chipDelta })
          .eq('id', me.id);
        if (pErr) throw pErr;
      }
      // hands.pot is left alone during play; it gets snapshotted on closeHand.
    } catch (e) {
      // rollback
      this.bets.set(prevBets);
      this.players.set(prevPlayers);
      this.recomputeTurn();
      throw e;
    }
  }

  /**
   * Closes the current hand and distributes the pot among the winners.
   * - 1 winner: gets the whole pot.
   * - N winners: pot is split equally; any odd-chip remainder goes to the first.
   * Pot is derived from the bets list so it can't be wrong due to a race.
   */
  async closeHand(winnerIds: string[]): Promise<void> {
    const hand = this.currentHand();
    if (!hand) throw new Error('No active hand');
    if (!winnerIds.length) throw new Error('Selecciona al menos un ganador');

    const winners = winnerIds
      .map((id) => this.players().find((p) => p.id === id))
      .filter((p): p is Player => !!p);
    if (winners.length !== winnerIds.length) throw new Error('Ganador inválido');

    const totalPot = this.currentPot();
    const n = winners.length;
    const baseShare = Math.floor(totalPot / n);
    const shares = winners.map((_, i) => baseShare + (i === 0 ? totalPot - baseShare * n : 0));

    // optimistic snapshot
    const prevPlayers = this.players();
    const prevHand = hand;

    const winShareById = new Map(winners.map((w, i) => [w.id, shares[i]]));
    this.players.set(
      prevPlayers.map((p) => {
        const share = winShareById.get(p.id);
        return share ? { ...p, chips: p.chips + share } : p;
      })
    );
    this.currentHand.set({
      ...hand,
      status: 'completed',
      winner_id: winners[0].id,
      winner_ids: winners.map((w) => w.id),
      pot: 0,
    });

    try {
      // update each winner's chips
      for (let i = 0; i < winners.length; i++) {
        const w = winners[i];
        const { error } = await this.supabase.client
          .from('players')
          .update({ chips: w.chips + shares[i] })
          .eq('id', w.id);
        if (error) throw error;
      }
      // mark hand completed (we also snapshot the final pot here so the
      // hands row matches reality even though we don't update it during play)
      const { error: hErr } = await this.supabase.client
        .from('hands')
        .update({
          status: 'completed',
          winner_id: winners[0].id,
          winner_ids: winners.map((w) => w.id),
          pot: totalPot,
          ended_at: new Date().toISOString(),
        })
        .eq('id', hand.id);
      if (hErr) throw hErr;
      // mark elimination on bust
      const busted = this.players().filter((p) => p.chips <= 0 && !p.is_eliminated);
      for (const p of busted) {
        await this.supabase.client.from('players').update({ is_eliminated: true }).eq('id', p.id);
      }
    } catch (e) {
      this.players.set(prevPlayers);
      this.currentHand.set(prevHand);
      throw e;
    }
  }

  async rebuy(playerId: string, amount: number): Promise<void> {
    if (amount <= 0) return;
    const player = this.players().find((p) => p.id === playerId);
    if (!player) return;
    const newChips = player.chips + amount;
    const newCount = (player.rebuy_count ?? 0) + 1;
    const { error } = await this.supabase.client
      .from('players')
      .update({
        chips: newChips,
        is_eliminated: false,
        rebuy_count: newCount,
      })
      .eq('id', playerId);
    if (error) throw error;
  }

  // ---------- realtime intake ----------

  onRoomChange(room: Room | null) {
    this.room.set(room);
  }

  onPlayerUpsert(p: Player) {
    const list = this.players();
    const idx = list.findIndex((x) => x.id === p.id);
    if (idx === -1) this.players.set([...list, p]);
    else {
      const next = [...list];
      next[idx] = p;
      this.players.set(next);
    }
  }

  onPlayerDelete(id: string) {
    this.players.set(this.players().filter((p) => p.id !== id));
  }

  onHandChange(h: Hand) {
    if (h.status === 'active') {
      this.currentHand.set(h);
    } else {
      const cur = this.currentHand();
      if (cur && cur.id === h.id) this.currentHand.set(h);
    }
  }

  onBetInsert(b: Bet) {
    const list = this.bets();
    if (list.some((x) => x.id === b.id)) return;
    // Replace the matching optimistic temp row IN PLACE so the array order
    // (and the "last bet" identity used by animation effects) doesn't shift
    // when the realtime echo arrives.
    const idx = list.findIndex(
      (x) =>
        x.id.startsWith('tmp-') &&
        x.player_id === b.player_id &&
        x.action === b.action &&
        x.amount === b.amount &&
        x.round === b.round
    );
    if (idx >= 0) {
      const next = list.slice();
      next[idx] = b;
      this.bets.set(next);
    } else {
      this.bets.set([...list, b]);
    }
    this.recomputeTurn();
  }

  // ---------- turn engine ----------

  private recomputeTurn() {
    const hand = this.currentHand();
    if (!hand || hand.status !== 'active') {
      this.currentTurnSeat.set(null);
      return;
    }
    const folded = this.foldedIds();
    const eligible = this.sortedPlayers().filter(
      (p) => !p.is_eliminated && !folded.has(p.id)
    );
    // 0–1 players left: nothing to play (host should close the hand).
    if (eligible.length <= 1) {
      this.currentTurnSeat.set(null);
      return;
    }
    const maxBet = this.currentMaxBet();
    // Only consider bets in the CURRENT round when deciding turn order.
    const roundBets = this.bets().filter(
      (b) => b.hand_id === hand.id && b.round === hand.current_round
    );
    const acted = new Set(roundBets.map((b) => b.player_id));
    const yetToAct = eligible.find((p) => !acted.has(p.id));
    if (yetToAct) {
      this.currentTurnSeat.set(yetToAct.seat_number);
      return;
    }
    const behind = eligible.find((p) => this.contributionFor(p.id) < maxBet);
    if (behind) {
      this.currentTurnSeat.set(behind.seat_number);
      return;
    }
    this.currentTurnSeat.set(null);
  }

  private advanceTurn() {
    this.recomputeTurn();
  }

  /** True when the current ROUND is closed (everyone matched or folded). */
  readonly canCloseRound = computed(() => {
    const hand = this.currentHand();
    if (!hand || hand.status !== 'active') return false;
    return this.currentTurnSeat() === null && this.soloWinner() === null;
  });

  /**
   * True when the host can finalize the hand:
   *   - we're at river and the round is closed, OR
   *   - only one player is left (everyone else folded), OR
   *   - we're at showdown.
   */
  readonly canCloseHand = computed(() => {
    const hand = this.currentHand();
    if (!hand || hand.status !== 'active') return false;
    if (this.soloWinner()) return true;
    if (hand.current_round === 'river' || hand.current_round === 'showdown') {
      return this.currentTurnSeat() === null;
    }
    return false;
  });

  reset() {
    this.room.set(null);
    this.players.set([]);
    this.currentHand.set(null);
    this.bets.set([]);
    this.currentTurnSeat.set(null);
  }
}
