import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { RoomService } from '../../core/services/room.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { ChipStackComponent } from '../../shared/components/chip-stack.component';
import { CardBackComponent } from '../../shared/components/card-back.component';
import { ChipFormatPipe } from '../../shared/pipes/chip-format.pipe';
import { ModalComponent } from '../../shared/components/modal.component';
import { ConfettiService } from '../../shared/components/confetti.service';
import { PokerHandsGuideComponent } from '../../shared/components/poker-hands-guide.component';
import { Player } from '../../models/player.model';
import { BetAction } from '../../models/bet.model';
import { ROUND_LABELS, ROUND_ORDER, RoundName } from '../../models/hand.model';

interface SeatLayout {
  player: Player;
  x: number; // 0..1 oval coordinate
  y: number;
}

@Component({
  selector: 'app-table',
  standalone: true,
  imports: [
    FormsModule,
    AvatarComponent,
    ChipStackComponent,
    CardBackComponent,
    ChipFormatPipe,
    ModalComponent,
    PokerHandsGuideComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('dealChips', [
      transition(':enter', [
        query('.deal-chip', [style({ opacity: 0, transform: 'scale(.4) translate(0,0)' })], {
          optional: true,
        }),
        query(
          '.deal-chip',
          [
            stagger(70, [
              animate(
                '600ms cubic-bezier(.2,.9,.3,1.1)',
                style({ opacity: 1, transform: 'scale(1) translate(var(--dx), var(--dy))' })
              ),
            ]),
          ],
          { optional: true }
        ),
      ]),
    ]),
    trigger('potCount', [
      transition('* => *', [
        style({ transform: 'scale(1.18)', color: '#f5d978' }),
        animate('260ms ease-out', style({ transform: 'scale(1)', color: '*' })),
      ]),
    ]),
    trigger('flyToPot', [
      transition(':enter', [
        style({ opacity: 1, transform: 'translate(0, 0) scale(1)' }),
        animate(
          '520ms cubic-bezier(.4,.1,.3,1)',
          style({ opacity: 0, transform: 'translate(var(--dx), var(--dy)) scale(.65)' })
        ),
      ]),
    ]),
    trigger('potToWinner', [
      transition(':enter', [
        style({ opacity: 1, transform: 'translate(0, 0) scale(1)' }),
        animate(
          '900ms cubic-bezier(.3,0,.2,1)',
          style({ opacity: 0, transform: 'translate(var(--dx), var(--dy)) scale(.7)' })
        ),
      ]),
    ]),
    trigger('raisePop', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translate(-50%, 20px) scale(.5) rotate(-8deg)' }),
        animate(
          '320ms cubic-bezier(.2,1.5,.3,1)',
          style({ opacity: 1, transform: 'translate(-50%, -110%) scale(1.1) rotate(2deg)' })
        ),
        animate(
          '180ms ease-out',
          style({ transform: 'translate(-50%, -120%) scale(1) rotate(0deg)' })
        ),
        animate(
          '700ms 600ms ease-in',
          style({ opacity: 0, transform: 'translate(-50%, -180%) scale(.9) rotate(0deg)' })
        ),
      ]),
    ]),
    trigger('raiseRing', [
      transition(':enter', [
        style({ opacity: 0.85, transform: 'translate(-50%, -50%) scale(.4)' }),
        animate(
          '900ms cubic-bezier(.2,.8,.2,1)',
          style({ opacity: 0, transform: 'translate(-50%, -50%) scale(2.4)' })
        ),
      ]),
    ]),
    trigger('screenFlash', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('120ms ease-out', style({ opacity: 1 })),
        animate('600ms ease-in', style({ opacity: 0 })),
      ]),
    ]),
  ],
  template: `
    <div class="min-h-dvh bg-ink flex flex-col px-3 py-4 relative">
      <!-- Full-screen flash on raise -->
      @if (raiseAnim(); as r) {
        <div
          class="fixed inset-0 pointer-events-none z-[55]"
          style="
            background: radial-gradient(ellipse at center, rgba(212,175,55,.18) 0%, rgba(185,28,28,.18) 35%, transparent 70%);
            mix-blend-mode: screen;
          "
          @screenFlash
        ></div>
      }

      <!-- ALL IN spectacle -->
      @if (allInAnim(); as ai) {
        <div class="fixed inset-0 pointer-events-none z-[70] flex items-center justify-center">
          <!-- red+gold radial vignette -->
          <div
            class="absolute inset-0 allin-vignette"
            style="background: radial-gradient(ellipse at center, rgba(185,28,28,.45) 0%, rgba(212,175,55,.25) 40%, rgba(0,0,0,.6) 100%);"
          ></div>

          <!-- chips flying in random directions -->
          <div class="absolute inset-0 overflow-hidden">
            @for (c of ai.chips; track $index) {
              <div
                class="allin-chip"
                [style.--dx]="c.dx + 'px'"
                [style.--dy]="c.dy + 'px'"
                [style.--rot]="c.rot + 'deg'"
              >
                <app-chip-stack [value]="c.value" [size]="c.size" />
              </div>
            }
          </div>

          <!-- giant ALL IN!! text -->
          <div class="absolute left-1/2 top-1/2 allin-text text-center" style="transform: translate(-50%, -50%);">
            <div
              class="font-display font-black text-7xl sm:text-8xl leading-none"
              style="
                background: linear-gradient(180deg, #fde58a 0%, #d4af37 40%, #b91c1c 100%);
                -webkit-background-clip: text;
                background-clip: text;
                color: transparent;
                text-shadow: 0 0 30px rgba(212,175,55,.7), 0 0 60px rgba(185,28,28,.6);
                letter-spacing: 0.04em;
              "
            >
              ALL IN!!
            </div>
            <div
              class="mt-2 font-display text-2xl"
              style="color: #fde58a; text-shadow: 0 2px 10px rgba(0,0,0,.8);"
            >
              {{ ai.playerName }}
            </div>
          </div>
        </div>
      }

      <!-- Header -->
      <header class="flex items-center justify-between mb-3">
        <div class="flex flex-col">
          <span class="text-[10px] uppercase tracking-[0.3em] text-amber-300/70">Sala</span>
          <span class="font-display text-lg gold-text">{{ rooms.room()?.name }}</span>
        </div>
        <div class="text-center">
          <span class="text-[10px] uppercase tracking-[0.3em] text-zinc-500">Mano</span>
          <div class="font-display text-xl text-amber-200">#{{ rooms.currentHand()?.hand_number ?? '—' }}</div>
        </div>
        <div class="flex gap-1.5">
          <button
            class="btn-ghost text-base px-3 py-2 leading-none"
            (click)="guideOpen.set(true)"
            title="Guía de manos de poker"
          >?</button>
          <button class="btn-ghost text-xs px-3 py-2" (click)="exit()">Salir</button>
        </div>
      </header>

      <!-- Round indicator -->
      @if (rooms.currentHand(); as h) {
        <div class="mx-auto mb-3 flex items-center gap-1.5 px-3 py-2 rounded-full ink-card w-fit">
          @for (r of roundSteps; track r.key; let i = $index) {
            <div class="flex items-center gap-1.5">
              <div
                class="flex flex-col items-center transition-all"
                [class.opacity-100]="isRoundActive(r.key, h.current_round)"
                [class.opacity-40]="!isRoundActive(r.key, h.current_round)"
              >
                <span
                  class="w-2.5 h-2.5 rounded-full transition-all"
                  [style.background]="
                    h.current_round === r.key
                      ? 'radial-gradient(circle, #fde58a, #d4af37)'
                      : isPastRound(r.key, h.current_round)
                        ? '#d4af37'
                        : 'rgba(255,255,255,.2)'
                  "
                  [style.boxShadow]="
                    h.current_round === r.key
                      ? '0 0 0 3px rgba(212,175,55,.35), 0 0 14px rgba(212,175,55,.7)'
                      : 'none'
                  "
                ></span>
                <span
                  class="text-[9px] uppercase tracking-widest mt-1 font-bold"
                  [class]="roundLabelClass(r.key, h.current_round)"
                >{{ r.label }}</span>
              </div>
              @if (i < roundSteps.length - 1) {
                <span class="w-4 h-px bg-amber-400/30 mt-[-12px]"></span>
              }
            </div>
          }
        </div>
      }

      <!-- Oval table -->
      <section
        class="relative rounded-[50%/45%] felt-bg shadow-innerSoft mx-auto w-full"
        style="aspect-ratio: 9/14; max-width: 480px; min-height: 540px; border: 8px solid #1a0d05; box-shadow: inset 0 0 60px rgba(0,0,0,.7), 0 18px 40px rgba(0,0,0,.7), 0 0 0 4px #d4af37;"
        [@dealChips]="dealKey()"
      >
        <!-- Felt logo (uses the room's name, auto-shrinks for long names) -->
        <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            class="font-display text-amber-300/15 tracking-widest text-center select-none uppercase leading-tight px-6"
            [style.fontSize.px]="feltLogoSize()"
          >{{ rooms.room()?.name }}</div>
        </div>

        <!-- Pot -->
        <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
          <div class="text-[10px] uppercase tracking-[0.3em] text-amber-300/80">Pot</div>
          <div [@potCount]="rooms.currentPot()" class="font-display gold-text text-3xl sm:text-4xl">
            {{ rooms.currentPot() | chipFormat }}
          </div>
          @if (rooms.currentPot() > 0) {
            <div class="mt-1 grid gap-1 justify-items-center"
              [style.gridTemplateColumns]="'repeat(' + potCols() + ', minmax(0, auto))'">
              @for (stack of potStacks(); track $index) {
                <app-chip-stack [value]="stack" [size]="42" />
              }
            </div>
          }
        </div>

        <!-- Players around oval -->
        @for (s of seats(); track s.player.id) {
          <div
            class="absolute z-10"
            [style.left.%]="s.x * 100"
            [style.top.%]="s.y * 100"
            style="transform: translate(-50%, -50%);"
          >
            <div class="flex flex-col items-center" [class.eliminated]="s.player.is_eliminated">
              <div
                class="relative rounded-full"
                [class.player-active-ring]="rooms.currentTurnPlayer()?.id === s.player.id && !s.player.is_eliminated"
              >
                <!-- Two face-down cards tucked behind the avatar -->
                @if (showCards(s.player)) {
                  <div class="absolute -top-6 left-1/2 -translate-x-1/2 flex items-start z-0 pointer-events-none">
                    <div style="margin-right: -10px;">
                      <app-card-back [size]="30" [tilt]="-16" />
                    </div>
                    <app-card-back [size]="30" [tilt]="16" />
                  </div>
                }
                <app-avatar [name]="s.player.display_name" [size]="56" />
                @if (s.player.is_host) {
                  <span class="absolute -top-1 -right-1 text-[10px] bg-amber-400 text-ink font-bold rounded-full px-1.5 py-0.5 z-10">★</span>
                }
                @if (s.player.rebuy_count > 0) {
                  <span
                    class="absolute -bottom-1 -left-1 text-[9px] font-bold rounded-full px-1.5 py-0.5 z-10 flex items-center gap-0.5"
                    style="background: linear-gradient(180deg, #ef4444, #b91c1c); color: white; border: 1.5px solid rgba(255,255,255,.45); box-shadow: 0 2px 6px rgba(0,0,0,.6);"
                    title="Rebuys"
                  >↻ {{ s.player.rebuy_count }}</span>
                }
              </div>
              <div class="mt-1 text-center">
                <div class="text-[11px] font-semibold leading-tight max-w-[80px] truncate">
                  {{ s.player.display_name }}
                </div>
                <div class="text-[10px] text-amber-300 font-bold">{{ s.player.chips | chipFormat }}</div>
                @if (lastAction(s.player.id); as a) {
                  <div class="text-[9px] uppercase tracking-wider mt-0.5"
                    [class.text-amber-300]="a !== 'fold'"
                    [class.text-zinc-500]="a === 'fold'"
                  >
                    {{ a }}
                    @if (a !== 'check' && a !== 'fold' && rooms.contributionFor(s.player.id) > 0) {
                      · {{ rooms.contributionFor(s.player.id) | chipFormat }}
                    }
                  </div>
                }
              </div>

              <!-- Bet stack toward center: scales visually with the contribution -->
              @if (rooms.contributionFor(s.player.id) > 0 && !foldedSet().has(s.player.id)) {
                <div class="mt-1 deal-chip"
                  [style.--dx]="'0px'"
                  [style.--dy]="'0px'"
                  style="opacity: 1; transform: scale(1);"
                >
                  <app-chip-stack
                    [value]="rooms.contributionFor(s.player.id)"
                    [size]="betChipSize(rooms.contributionFor(s.player.id))"
                  />
                </div>
              }

              @if (lastBetAnim()?.playerId === s.player.id) {
                <div
                  class="absolute pointer-events-none"
                  [style.--dx]="potVector(s).x + 'px'"
                  [style.--dy]="potVector(s).y + 'px'"
                  @flyToPot
                >
                  <app-chip-stack
                    [value]="lastBetAnim()!.amount"
                    [size]="betChipSize(lastBetAnim()!.amount)"
                  />
                </div>
              }

              @if (raiseAnim()?.playerId === s.player.id) {
                <!-- expanding red+gold ring around the raiser -->
                <div
                  class="absolute left-1/2 top-7 w-20 h-20 rounded-full pointer-events-none z-30"
                  style="
                    background: radial-gradient(closest-side, transparent 55%, rgba(212,175,55,.45) 65%, rgba(185,28,28,.55) 80%, transparent 100%);
                    box-shadow: 0 0 30px rgba(212,175,55,.6), 0 0 50px rgba(185,28,28,.5);
                  "
                  @raiseRing
                ></div>
                <!-- floating RAISE badge -->
                <div
                  class="absolute left-1/2 top-0 pointer-events-none z-40"
                  @raisePop
                >
                  <div
                    class="font-display font-black text-lg leading-none px-3 py-1.5 rounded-md whitespace-nowrap"
                    style="
                      background: linear-gradient(180deg, #fde58a 0%, #d4af37 50%, #b91c1c 100%);
                      color: #0b0b0d;
                      border: 2px solid rgba(255,255,255,.55);
                      box-shadow: 0 4px 14px rgba(185,28,28,.55), 0 0 24px rgba(212,175,55,.55);
                      letter-spacing: 0.08em;
                    "
                  >
                    {{ raiseAnim()!.action === 'raise' ? 'RAISE' : 'BET' }}
                    +{{ raiseAnim()!.amount | chipFormat }}
                  </div>
                </div>
              }

              @if (winnerTarget(s.player.id); as wt) {
                <div
                  class="absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none animate-glow"
                >
                  <span class="text-[10px] uppercase tracking-widest gold-text font-bold">+{{ wt.amount | chipFormat }}</span>
                </div>
              }
            </div>
          </div>
        }

        <!-- Winner pot-to-winner animation (one fly per winner for split pots) -->
        @if (winnerAnim(); as wa) {
          @for (t of wa.targets; track t.playerId) {
            <div
              class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30"
              [style.--dx]="t.dx + 'px'"
              [style.--dy]="t.dy + 'px'"
              @potToWinner
            >
              <app-chip-stack [value]="t.amount" [size]="40" [maxChips]="6" />
            </div>
          }
        }
      </section>

      <!-- Action panel -->
      <section class="mt-4 mx-auto w-full max-w-md">
        @if (myTurn()) {
          <div class="ink-card p-3">
            <p class="text-xs text-zinc-400 mb-2 text-center">
              Tu turno · Apuesta máxima: <span class="text-amber-300">{{ rooms.currentMaxBet() | chipFormat }}</span>
              · Te falta: <span class="text-amber-300">{{ toCall() | chipFormat }}</span>
            </p>
            <div class="grid grid-cols-2 gap-2">
              @if (rooms.currentMaxBet() === 0) {
                <button class="btn-ghost" (click)="act('check')">Check</button>
                <button class="btn-gold" (click)="openBet('bet')">Bet</button>
              } @else {
                <button class="btn-ghost" (click)="act('call')" [disabled]="(rooms.me()?.chips ?? 0) === 0 && toCall() > 0">
                  Call {{ toCall() | chipFormat }}
                </button>
                <button class="btn-gold" (click)="openBet('raise')">Raise</button>
              }
              <button class="btn-danger col-span-2" (click)="act('fold')">Fold</button>
            </div>
          </div>
        } @else if (rooms.me()?.is_eliminated) {
          <div class="ink-card p-3 text-center text-zinc-400 text-sm">
            Estás eliminado. Esperando que el host abra rebuy o cierre sesión.
          </div>
        } @else {
          <div class="ink-card p-3 text-center text-zinc-400 text-sm">
            Turno de <span class="text-amber-300 font-semibold">{{ rooms.currentTurnPlayer()?.display_name ?? '—' }}</span>
          </div>
        }

        @if (rooms.isHost()) {
          <div class="ink-card p-3 mt-3">
            <p class="text-xs text-amber-300/80 uppercase tracking-widest mb-2">Panel del host</p>

            @if (rooms.soloWinner(); as w) {
              <p class="text-xs text-emerald-300 mb-2">
                Solo queda <strong>{{ w.display_name }}</strong> · cierra la mano para darle el pot
              </p>
            }

            <div class="grid grid-cols-2 gap-2">
              <!-- Close round → only when round is settled and not at river/showdown -->
              <button
                class="btn-ghost col-span-2"
                (click)="closeRound()"
                [disabled]="!canCloseRound()"
              >
                Cerrar ronda → {{ nextRoundLabel() }}
              </button>

              <button
                class="btn-gold col-span-2"
                (click)="openCloseHand()"
                [disabled]="!canCloseHand()"
              >
                {{ rooms.soloWinner() ? 'Dar pot a ' + rooms.soloWinner()!.display_name : 'Cerrar mano' }}
              </button>

              <button class="btn-ghost" (click)="newHand()" [disabled]="newHandDisabled()">Nueva mano</button>
              @if (rooms.room()?.allow_rebuy) {
                <button class="btn-ghost" (click)="openRebuy()">Rebuy</button>
              } @else {
                <span></span>
              }
              <button class="btn-danger col-span-2" (click)="endSession()">Terminar sesión</button>
            </div>
          </div>
        }
      </section>
    </div>

    <!-- Bet/raise modal -->
    @if (betMode(); as m) {
      <app-modal [title]="m === 'bet' ? 'Apostar' : 'Raise'" (closed)="betMode.set(null)">
        <div class="flex flex-col gap-4">
          <p class="text-sm text-zinc-400">
            Tienes <span class="text-amber-300">{{ rooms.me()?.chips | chipFormat }}</span> fichas.
            @if (m === 'raise') {
              · Para superar debes pasar de <span class="text-amber-300">{{ rooms.currentMaxBet() | chipFormat }}</span>.
            }
          </p>

          <!-- Quick presets -->
          <div class="grid grid-cols-4 gap-2">
            @for (preset of presets(); track preset) {
              <button
                type="button"
                class="rounded-lg py-2 text-sm font-bold transition-colors"
                [class]="
                  betAmount === preset
                    ? 'bg-amber-500 text-ink border border-amber-300 shadow-[0_0_0_2px_rgba(212,175,55,.3)]'
                    : 'bg-white/5 text-amber-200 border border-amber-400/30 hover:bg-amber-500/15'
                "
                (click)="betAmount = preset"
              >{{ preset | chipFormat }}</button>
            }
            <button
              type="button"
              class="rounded-lg py-2 text-sm font-bold col-span-4 transition-colors"
              [class]="
                betAmount === maxBetAmount()
                  ? 'bg-carmine text-white border border-red-300'
                  : 'bg-red-900/30 text-red-200 border border-red-500/40 hover:bg-red-700/30'
              "
              (click)="betAmount = maxBetAmount()"
            >All-in · {{ maxBetAmount() | chipFormat }}</button>
          </div>

          <input
            type="number"
            class="input-casino code-display text-center text-2xl"
            [(ngModel)]="betAmount"
            [min]="minBetAmount()"
            [max]="maxBetAmount()"
          />
          <input
            type="range"
            [min]="minBetAmount()"
            [max]="maxBetAmount()"
            step="1"
            [(ngModel)]="betAmount"
            class="accent-amber-500"
          />
          <div class="flex gap-2">
            <button class="btn-ghost flex-1" (click)="betMode.set(null)">Cancelar</button>
            <button class="btn-gold flex-1" (click)="confirmBet()">Confirmar</button>
          </div>
        </div>
      </app-modal>
    }

    <!-- Close hand modal -->
    @if (closeHandOpen()) {
      <app-modal title="Cerrar mano" (closed)="closeCloseHand()">
        <p class="text-sm text-zinc-400 mb-3">
          Pot: <span class="text-amber-300">{{ rooms.currentPot() | chipFormat }}</span> fichas.
          Selecciona uno o varios ganadores — el pot se reparte por igual.
        </p>
        @if (selectedWinners().length > 1) {
          <p class="text-xs text-emerald-300 mb-2">
            Split pot · {{ selectedWinners().length }} ganadores ·
            <span class="font-bold">{{ winnerShare() | chipFormat }}</span> fichas cada uno
            @if (winnerRemainder() > 0) {
              <span class="text-amber-300/70">(+{{ winnerRemainder() }} al primero)</span>
            }
          </p>
        }
        <div class="flex flex-col gap-2 max-h-72 overflow-auto scroll-hide">
          @for (p of eligibleWinners(); track p.id) {
            <button
              type="button"
              class="flex items-center gap-3 text-left p-2 rounded-lg border transition-colors"
              [class]="
                isSelectedWinner(p.id)
                  ? 'bg-amber-500/15 border-amber-400/70'
                  : 'bg-white/5 border-amber-400/20 hover:bg-amber-500/10'
              "
              (click)="toggleWinner(p.id)"
            >
              <span
                class="w-5 h-5 rounded-md border-2 flex items-center justify-center text-ink font-black text-xs"
                [class]="
                  isSelectedWinner(p.id)
                    ? 'bg-amber-400 border-amber-300'
                    : 'border-amber-400/40'
                "
              >{{ isSelectedWinner(p.id) ? '✓' : '' }}</span>
              <app-avatar [name]="p.display_name" [size]="36" />
              <span class="flex-1">{{ p.display_name }}</span>
              <span class="text-xs text-zinc-400">{{ p.chips | chipFormat }}</span>
            </button>
          }
        </div>
        <div class="flex gap-2 mt-4">
          <button class="btn-ghost flex-1" (click)="closeCloseHand()">Cancelar</button>
          <button
            class="btn-gold flex-1"
            (click)="confirmWinners()"
            [disabled]="selectedWinners().length === 0"
          >
            {{ selectedWinners().length > 1
              ? 'Repartir pot (' + selectedWinners().length + ')'
              : 'Dar pot' }}
          </button>
        </div>
      </app-modal>
    }

    <!-- Poker hands guide -->
    @if (guideOpen()) {
      <app-poker-hands-guide (closed)="guideOpen.set(false)" />
    }

    <!-- Rebuy modal -->
    @if (rebuyOpen()) {
      <app-modal title="Rebuy" (closed)="rebuyOpen.set(false)">
        <p class="text-sm text-zinc-400 mb-3">Selecciona jugador y cantidad:</p>
        <select class="input-casino mb-3" [(ngModel)]="rebuyPlayerId">
          @for (p of rooms.sortedPlayers(); track p.id) {
            <option [value]="p.id">
              {{ p.display_name }} · {{ p.chips | chipFormat }} fichas
              @if (p.rebuy_count > 0) { · ↻{{ p.rebuy_count }} }
            </option>
          }
        </select>
        <input type="number" class="input-casino mb-3" [(ngModel)]="rebuyAmount" min="1" />
        <div class="flex gap-2">
          <button class="btn-ghost flex-1" (click)="rebuyOpen.set(false)">Cancelar</button>
          <button class="btn-gold flex-1" (click)="confirmRebuy()">Aplicar</button>
        </div>
      </app-modal>
    }
  `,
})
export class TableComponent {
  protected rooms = inject(RoomService);
  private router = inject(Router);
  private toasts = inject(ToastService);
  private confetti = inject(ConfettiService);

  protected betMode = signal<'bet' | 'raise' | null>(null);
  protected betAmount = 0;
  protected closeHandOpen = signal(false);
  protected selectedWinners = signal<string[]>([]);
  protected rebuyOpen = signal(false);
  protected guideOpen = signal(false);
  protected rebuyPlayerId = '';
  protected rebuyAmount = 0;
  protected lastBetAnim = signal<{ playerId: string; amount: number; ts: number } | null>(null);
  protected raiseAnim = signal<{ playerId: string; amount: number; action: 'bet' | 'raise'; ts: number } | null>(null);
  protected winnerAnim = signal<{
    targets: { playerId: string; amount: number; dx: number; dy: number }[];
    ts: number;
  } | null>(null);
  protected allInAnim = signal<{
    playerName: string;
    chips: { dx: number; dy: number; rot: number; size: number; value: number }[];
    ts: number;
  } | null>(null);

  /** Used as anim trigger key — changes when the active hand changes (deal animation). */
  protected dealKey = computed(() => this.rooms.currentHand()?.id ?? 'none');

  protected seats = computed<SeatLayout[]>(() => {
    const players = this.rooms.sortedPlayers();
    const n = players.length;
    if (n === 0) return [];
    const result: SeatLayout[] = [];
    // Ellipse perimeter — start at bottom (current player) and walk counterclockwise.
    for (let i = 0; i < n; i++) {
      const t = -Math.PI / 2 + (i / n) * Math.PI * 2 + Math.PI; // start at bottom
      const x = 0.5 + 0.42 * Math.cos(t);
      const y = 0.5 + 0.42 * Math.sin(t);
      result.push({ player: players[i], x, y });
    }
    return result;
  });

  protected foldedSet = computed(() => this.rooms.foldedIds());

  protected myTurn = computed(() => {
    const me = this.rooms.me();
    if (!me) return false;
    const hand = this.rooms.currentHand();
    if (!hand || hand.status !== 'active') return false;
    if (me.is_eliminated) return false;
    if (this.foldedSet().has(me.id)) return false;
    return this.rooms.currentTurnSeat() === me.seat_number;
  });

  protected toCall = computed(() => {
    const me = this.rooms.me();
    if (!me) return 0;
    return Math.max(0, this.rooms.currentMaxBet() - this.rooms.contributionFor(me.id));
  });

  protected canCloseHand = computed(() => this.rooms.canCloseHand());
  protected canCloseRound = computed(() => this.rooms.canCloseRound());

  protected newHandDisabled = computed(() => {
    const h = this.rooms.currentHand();
    return !h || h.status === 'active';
  });

  protected readonly roundSteps = ROUND_ORDER.map((key) => ({
    key,
    label: ROUND_LABELS[key],
  }));

  protected nextRoundLabel = computed(() => {
    const cur = this.rooms.currentHand()?.current_round;
    if (!cur) return '—';
    const i = ROUND_ORDER.indexOf(cur);
    if (i < 0 || i >= ROUND_ORDER.length - 1) return 'Showdown';
    return ROUND_LABELS[ROUND_ORDER[i + 1]];
  });

  isRoundActive(step: RoundName, current: RoundName): boolean {
    return ROUND_ORDER.indexOf(step) <= ROUND_ORDER.indexOf(current);
  }

  isPastRound(step: RoundName, current: RoundName): boolean {
    return ROUND_ORDER.indexOf(step) < ROUND_ORDER.indexOf(current);
  }

  roundLabelClass(step: RoundName, current: RoundName): string {
    if (current === step) return 'text-amber-200';
    if (this.isPastRound(step, current)) return 'text-amber-400/70';
    return 'text-zinc-500';
  }

  protected eligibleWinners = computed(() =>
    this.rooms.sortedPlayers().filter((p) => !p.is_eliminated)
  );

  /**
   * Max bettable: chips left + what we already put in this hand
   * (because raise/bet `amount` is the new TOTAL contribution, not the delta).
   */
  protected maxBetAmount = computed(() => {
    const me = this.rooms.me();
    if (!me) return 0;
    return me.chips + this.rooms.contributionFor(me.id);
  });

  protected minBetAmount = computed(() =>
    this.betMode() === 'raise' ? this.rooms.currentMaxBet() + 1 : 1
  );

  /**
   * Splits the pot value into multiple visual stacks for a richer "pile" look.
   * Up to 8 stacks for big pots, arranged in 1–2 rows.
   */
  protected potStacks = computed<number[]>(() => {
    const pot = this.rooms.currentPot();
    if (pot <= 0) return [];
    let n: number;
    if (pot < 50) n = 1;
    else if (pot < 200) n = 2;
    else if (pot < 600) n = 3;
    else if (pot < 1500) n = 4;
    else if (pot < 4000) n = 6;
    else n = 8;
    const base = Math.floor(pot / n);
    const stacks = Array.from({ length: n }, () => base);
    stacks[0] += pot - base * n;
    return stacks;
  });

  /** Columns in the pot grid — keeps it visually balanced (max 4 wide). */
  protected potCols = computed(() => Math.min(4, this.potStacks().length));

  /** Felt logo font size — shrinks for long room names so it never wraps badly. */
  protected feltLogoSize = computed(() => {
    const name = this.rooms.room()?.name ?? '';
    const len = name.length;
    if (len <= 8) return 64;
    if (len <= 14) return 48;
    if (len <= 22) return 34;
    return 26;
  });

  /** Show the two card backs only when the player is dealt in for the current hand. */
  showCards(player: Player): boolean {
    if (player.is_eliminated) return false;
    const hand = this.rooms.currentHand();
    if (!hand || hand.status !== 'active') return false;
    if (this.rooms.foldedIds().has(player.id)) return false;
    return true;
  }

  /** Quick-bet preset chips, filtered to what's actually playable right now. */
  protected presets = computed(() => {
    const base = [5, 10, 25, 50, 100, 250, 500, 1000];
    const min = this.minBetAmount();
    const max = this.maxBetAmount();
    return base.filter((v) => v >= min && v < max);
  });

  constructor() {
    // Navigate when room status flips
    effect(() => {
      const r = this.rooms.room();
      if (r?.status === 'ended') this.router.navigate(['/summary', r.id]);
      else if (r?.status === 'waiting') this.router.navigate(['/lobby', r.id]);
    });

    // Trigger bet-fly + (for bet/raise) the dramatic raise pop on new bets.
    // Dedup by SIGNATURE so the realtime echo of an optimistic bet (where
    // only the row id changes) does not re-fire the animations.
    let lastSeenSig = '';
    effect(() => {
      const list = this.rooms.bets();
      const last = list[list.length - 1];
      if (!last) return;
      const sig = `${last.player_id}|${last.action}|${last.amount}|${last.round}`;
      if (sig === lastSeenSig) return;
      lastSeenSig = sig;
      if (last.action === 'check' || last.action === 'fold' || last.amount <= 0) return;

      this.lastBetAnim.set({ playerId: last.player_id, amount: last.amount, ts: Date.now() });
      setTimeout(() => {
        const cur = this.lastBetAnim();
        if (cur && cur.playerId === last.player_id && cur.amount === last.amount) {
          this.lastBetAnim.set(null);
        }
      }, 600);

      if (last.action === 'bet' || last.action === 'raise') {
        const stamp = Date.now();
        this.raiseAnim.set({
          playerId: last.player_id,
          amount: last.amount,
          action: last.action,
          ts: stamp,
        });
        setTimeout(() => {
          const cur = this.raiseAnim();
          if (cur && cur.ts === stamp) this.raiseAnim.set(null);
        }, 1700);
      }

      // Detect ALL-IN: player put in chips AND now has 0 left.
      // Read players() untracked so a chip update doesn't re-trigger this effect.
      const player = untracked(() =>
        this.rooms.players().find((p) => p.id === last.player_id)
      );
      const isAggressive =
        last.action === 'bet' || last.action === 'raise' || last.action === 'call';
      if (player && player.chips === 0 && isAggressive && last.amount > 0) {
        this.triggerAllIn(player.display_name);
      }
    });

    // Trigger winner animation when a hand completes (handles split pots)
    let lastHandStatus: string | null = null;
    let lastHandId: string | null = null;
    effect(() => {
      const h = this.rooms.currentHand();
      if (!h) return;
      if (h.id === lastHandId && h.status === lastHandStatus) return;
      const becameCompleted =
        h.status === 'completed' && (lastHandStatus !== 'completed' || h.id !== lastHandId);
      lastHandId = h.id;
      lastHandStatus = h.status;

      if (becameCompleted) {
        const ids = h.winner_ids?.length ? h.winner_ids : h.winner_id ? [h.winner_id] : [];
        if (ids.length > 0) {
          const ovalW = Math.min(window.innerWidth - 24, 480);
          const ovalH = (ovalW * 14) / 9;
          // Use the pot snapshot recorded just before close — currentPot()
          // also still works because bets aren't cleared yet.
          const totalPot = this.lastKnownPot > 0 ? this.lastKnownPot : this.rooms.currentPot();
          const baseShare = Math.floor(totalPot / ids.length);
          const seats = this.seats();
          const targets = ids
            .map((id, i) => {
              const seat = seats.find((s) => s.player.id === id);
              if (!seat) return null;
              return {
                playerId: id,
                amount: baseShare + (i === 0 ? totalPot - baseShare * ids.length : 0),
                dx: (seat.x - 0.5) * ovalW,
                dy: (seat.y - 0.5) * ovalH,
              };
            })
            .filter((t): t is { playerId: string; amount: number; dx: number; dy: number } => !!t);
          if (targets.length) {
            this.winnerAnim.set({ targets, ts: Date.now() });
            this.confetti.burstWinner();
            setTimeout(() => this.winnerAnim.set(null), 1400);
          }
        }
      }
      if (h.status === 'active') this.lastKnownPot = this.rooms.currentPot();
    });
  }

  private lastKnownPot = 0;

  potVector(s: SeatLayout) {
    const ovalW = Math.min(window.innerWidth - 24, 480);
    const ovalH = (ovalW * 14) / 9;
    return {
      x: (0.5 - s.x) * ovalW,
      y: (0.5 - s.y) * ovalH,
    };
  }

  /**
   * Fires the full-screen ALL IN!! spectacle: chips spraying outward,
   * red+gold vignette, giant text, two-cannon confetti.
   * Never overlaps — if one is already running, this is a no-op.
   */
  private triggerAllIn(playerName: string) {
    if (this.allInAnim()) return;
    const ts = Date.now();
    const chips = Array.from({ length: 16 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = 220 + Math.random() * 280;
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        rot: (Math.random() - 0.5) * 720,
        size: 32 + Math.round(Math.random() * 22),
        value: [25, 100, 500, 1000][Math.floor(Math.random() * 4)],
      };
    });
    this.allInAnim.set({ playerName, chips, ts });
    this.confetti.burstAllIn();
    setTimeout(() => {
      const c = this.allInAnim();
      if (c && c.ts === ts) this.allInAnim.set(null);
    }, 2300);
  }

  /** Chip size for the player's bet stack — grows with the bet, capped to fit the avatar. */
  betChipSize(value: number): number {
    if (value <= 0) return 18;
    if (value < 25) return 18;
    if (value < 100) return 22;
    if (value < 500) return 26;
    return 30;
  }

  lastAction(playerId: string) {
    return this.rooms.lastActionFor(playerId);
  }

  async act(action: BetAction) {
    try {
      await this.rooms.submitAction(action, 0);
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo registrar');
    }
  }

  openBet(mode: 'bet' | 'raise') {
    this.betMode.set(mode);
    const max = this.maxBetAmount();
    const min = mode === 'raise' ? this.rooms.currentMaxBet() + 1 : 1;
    const preferred = mode === 'bet' ? 25 : Math.max(min, this.rooms.currentMaxBet() * 2);
    this.betAmount = Math.max(min, Math.min(max, preferred));
  }

  async confirmBet() {
    const mode = this.betMode();
    if (!mode) return;
    try {
      await this.rooms.submitAction(mode, this.betAmount);
      this.betMode.set(null);
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo apostar');
    }
  }

  openCloseHand() {
    // Solo winner shortcut — no need to pick from a list
    const solo = this.rooms.soloWinner();
    if (solo) {
      this.submitWinners([solo.id], solo.display_name);
      return;
    }
    this.selectedWinners.set([]);
    this.closeHandOpen.set(true);
  }

  closeCloseHand() {
    this.closeHandOpen.set(false);
    this.selectedWinners.set([]);
  }

  isSelectedWinner(playerId: string): boolean {
    return this.selectedWinners().includes(playerId);
  }

  toggleWinner(playerId: string) {
    const cur = this.selectedWinners();
    if (cur.includes(playerId)) {
      this.selectedWinners.set(cur.filter((id) => id !== playerId));
    } else {
      this.selectedWinners.set([...cur, playerId]);
    }
  }

  protected winnerShare = computed(() => {
    const n = this.selectedWinners().length;
    const pot = this.rooms.currentPot();
    return n > 0 ? Math.floor(pot / n) : 0;
  });

  protected winnerRemainder = computed(() => {
    const n = this.selectedWinners().length;
    const pot = this.rooms.currentPot();
    return n > 0 ? pot - this.winnerShare() * n : 0;
  });

  /** For per-player "+X" floating badge during the winner animation. */
  winnerTarget(playerId: string) {
    const wa = this.winnerAnim();
    if (!wa) return null;
    return wa.targets.find((t) => t.playerId === playerId) ?? null;
  }

  async confirmWinners() {
    const ids = this.selectedWinners();
    if (!ids.length) return;
    const names = ids
      .map((id) => this.rooms.players().find((p) => p.id === id)?.display_name)
      .filter(Boolean)
      .join(', ');
    await this.submitWinners(ids, names || 'el ganador');
  }

  private async submitWinners(ids: string[], label: string) {
    try {
      await this.rooms.closeHand(ids);
      this.closeCloseHand();
      this.toasts.success(
        ids.length > 1 ? `Pot dividido entre ${ids.length} ganadores` : `${label} se llevó el pot`
      );
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'Error al cerrar mano');
    }
  }

  async closeRound() {
    const next = this.nextRoundLabel();
    try {
      await this.rooms.closeRound();
      this.toasts.success('Ronda cerrada · ' + next);
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo cerrar la ronda');
    }
  }

  async newHand() {
    try {
      await this.rooms.openNewHand();
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo abrir mano');
    }
  }

  openRebuy() {
    this.rebuyOpen.set(true);
    const me = this.rooms.me();
    this.rebuyPlayerId = me?.id ?? this.rooms.players()[0]?.id ?? '';
    this.rebuyAmount = this.rooms.room()?.initial_chips ?? 1000;
  }

  async confirmRebuy() {
    if (!this.rebuyPlayerId || this.rebuyAmount <= 0) return;
    try {
      await this.rooms.rebuy(this.rebuyPlayerId, this.rebuyAmount);
      this.rebuyOpen.set(false);
      this.toasts.success('Rebuy aplicado');
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo aplicar rebuy');
    }
  }

  async endSession() {
    if (!confirm('¿Terminar la sesión? Esto cerrará la sala para todos.')) return;
    try {
      await this.rooms.endSession();
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'Error al terminar');
    }
  }

  exit() {
    this.rooms.reset();
    this.router.navigate(['/']);
  }
}
