import { Injectable, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { SupabaseService } from './supabase.service';
import { RoomService } from './room.service';
import { Bet } from '../../models/bet.model';
import { Hand } from '../../models/hand.model';
import { Player } from '../../models/player.model';
import { Room } from '../../models/room.model';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private supabase = inject(SupabaseService);
  private rooms = inject(RoomService);
  private channel: RealtimeChannel | null = null;
  private currentRoomId: string | null = null;
  private reconnectTimer: any = null;

  /**
   * Subscribes to all postgres changes scoped to the given room.
   * Auto-reconnects if the channel drops.
   */
  attach(roomId: string) {
    if (this.currentRoomId === roomId && this.channel) return;
    this.detach();
    this.currentRoomId = roomId;
    this.subscribe(roomId);
  }

  private subscribe(roomId: string) {
    const ch = this.supabase.client
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => {
          const next = (payload.new as Room) ?? null;
          if (next) this.rooms.onRoomChange(next);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        (payload) => this.rooms.onPlayerUpsert(payload.new as Player)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        (payload) => this.rooms.onPlayerUpsert(payload.new as Player)
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        (payload) => this.rooms.onPlayerDelete((payload.old as Player).id)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hands', filter: `room_id=eq.${roomId}` },
        (payload) => {
          const h = payload.new as Hand;
          if (h) this.rooms.onHandChange(h);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'bets' },
        (payload) => {
          // Bet rows don't carry room_id; the RoomService filters by hand_id internally.
          const b = payload.new as Bet;
          const handId = this.rooms.currentHand()?.id;
          if (b.hand_id === handId) this.rooms.onBetInsert(b);
        }
      )
      .subscribe((status) => {
        // When the channel closes / errors, retry with backoff.
        if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          this.scheduleReconnect();
        }
      });
    this.channel = ch;
  }

  private scheduleReconnect() {
    if (this.reconnectTimer || !this.currentRoomId) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      const id = this.currentRoomId;
      if (!id) return;
      try {
        if (this.channel) this.supabase.client.removeChannel(this.channel);
      } catch {}
      this.channel = null;
      this.subscribe(id);
    }, 1500);
  }

  detach() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.channel) {
      try {
        this.supabase.client.removeChannel(this.channel);
      } catch {}
      this.channel = null;
    }
    this.currentRoomId = null;
  }
}
