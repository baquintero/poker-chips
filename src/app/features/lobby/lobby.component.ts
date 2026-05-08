import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from '../../core/services/room.service';
import { ToastService } from '../../core/services/toast.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { ChipFormatPipe } from '../../shared/pipes/chip-format.pipe';
import { PokerHandsGuideComponent } from '../../shared/components/poker-hands-guide.component';

@Component({
  selector: 'app-lobby',
  standalone: true,
  imports: [AvatarComponent, ChipFormatPipe, PokerHandsGuideComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh felt-bg flex flex-col px-5 py-6">
      <header class="text-center mb-6">
        <p class="uppercase text-xs tracking-[0.4em] text-amber-300/70">Sala</p>
        <h1 class="font-display text-4xl gold-text">{{ rooms.room()?.name }}</h1>
      </header>

      <section class="ink-card p-5 mb-6 mx-auto w-full max-w-md text-center">
        <p class="text-zinc-400 text-sm mb-2">Código de la sala</p>
        <div class="code-display text-4xl gold-text mb-4 select-all">{{ rooms.room()?.code }}</div>
        <button class="btn-ghost w-full" (click)="copyCode()">
          {{ copied() ? '✓ Copiado' : 'Copiar código' }}
        </button>
        <p class="text-xs text-zinc-500 mt-3">
          Fichas iniciales: <span class="text-amber-300">{{ rooms.room()?.initial_chips | chipFormat }}</span>
          · Rebuy: <span class="text-amber-300">{{ rooms.room()?.allow_rebuy ? 'Sí' : 'No' }}</span>
        </p>
      </section>

      <section class="mx-auto w-full max-w-md flex-1">
        <h2 class="font-display text-2xl text-amber-200 mb-3">Jugadores ({{ rooms.players().length }})</h2>
        <ul class="flex flex-col gap-3">
          @for (p of rooms.sortedPlayers(); track p.id) {
            <li class="ink-card p-3 flex items-center gap-3 animate-[floatUp_0.4s_ease-out]">
              <app-avatar [name]="p.display_name" [size]="48" />
              <div class="flex-1 min-w-0">
                <p class="font-semibold truncate">
                  {{ p.display_name }}
                  @if (p.is_host) {
                    <span class="text-amber-400 text-xs ml-2">★ HOST</span>
                  }
                  @if (p.user_id === rooms.me()?.user_id) {
                    <span class="text-emerald-400 text-xs ml-2">tú</span>
                  }
                </p>
                <p class="text-xs text-zinc-400">
                  Asiento {{ p.seat_number + 1 }} · {{ p.chips | chipFormat }} fichas
                  @if (p.rebuy_count > 0) {
                    · <span class="text-red-400 font-semibold">↻ {{ p.rebuy_count }} rebuy{{ p.rebuy_count > 1 ? 's' : '' }}</span>
                  }
                </p>
              </div>
            </li>
          }
        </ul>
      </section>

      <footer class="mt-6 mx-auto w-full max-w-md flex flex-col gap-3">
        @if (rooms.isHost()) {
          <button
            class="btn-gold text-lg"
            (click)="startGame()"
            [disabled]="rooms.players().length < 2 || starting()"
          >
            {{ starting() ? 'Iniciando…' : rooms.players().length < 2 ? 'Esperando jugadores…' : 'Iniciar partida' }}
          </button>
        } @else {
          <p class="text-center text-zinc-400 text-sm py-3">
            Esperando que el host inicie la partida…
          </p>
        }
        <button class="btn-ghost text-sm" (click)="guideOpen.set(true)">📖 Guía de manos</button>
        <button class="btn-ghost text-sm" (click)="leave()">Salir</button>
      </footer>
    </div>

    @if (guideOpen()) {
      <app-poker-hands-guide (closed)="guideOpen.set(false)" />
    }
  `,
})
export class LobbyComponent implements OnInit, OnDestroy {
  protected rooms = inject(RoomService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toasts = inject(ToastService);

  protected copied = signal(false);
  protected starting = signal(false);
  protected guideOpen = signal(false);

  constructor() {
    // navigate when host transitions to playing
    effect(() => {
      const r = this.rooms.room();
      if (r?.status === 'playing') {
        this.router.navigate(['/table', r.id]);
      } else if (r?.status === 'ended') {
        this.router.navigate(['/summary', r.id]);
      }
    });
  }

  ngOnInit() {
    // guard already loaded the room
  }

  ngOnDestroy() {}

  copyCode() {
    const code = this.rooms.room()?.code;
    if (!code) return;
    navigator.clipboard?.writeText(code).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }

  async startGame() {
    this.starting.set(true);
    try {
      await this.rooms.startGame();
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo iniciar');
    } finally {
      this.starting.set(false);
    }
  }

  leave() {
    this.rooms.reset();
    this.router.navigate(['/']);
  }
}
