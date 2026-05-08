import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { RoomService } from '../../core/services/room.service';
import { AvatarComponent } from '../../shared/components/avatar.component';
import { ChipFormatPipe } from '../../shared/pipes/chip-format.pipe';
import { ConfettiService } from '../../shared/components/confetti.service';

@Component({
  selector: 'app-summary',
  standalone: true,
  imports: [AvatarComponent, ChipFormatPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('podium', [
      transition(':enter', [
        query(
          '.podium-step',
          [
            style({ opacity: 0, transform: 'translateY(40px)' }),
            stagger(180, [
              animate(
                '700ms cubic-bezier(.2,.9,.3,1.2)',
                style({ opacity: 1, transform: 'translateY(0)' })
              ),
            ]),
          ],
          { optional: true }
        ),
      ]),
    ]),
    trigger('row', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-12px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),
  ],
  template: `
    <div class="min-h-dvh bg-ink flex flex-col items-center px-5 py-8 felt-bg">
      <header class="text-center mb-8">
        <p class="uppercase text-xs tracking-[0.4em] text-amber-300/70">Final</p>
        <h1 class="font-display text-4xl gold-text mt-2">{{ rooms.room()?.name }}</h1>
        <p class="text-zinc-400 text-sm mt-1">Resultados de la sesión</p>
      </header>

      @if (top3().length > 0) {
        <section class="w-full max-w-md mb-8" @podium>
          <div class="flex items-end justify-center gap-3 h-64">
            <!-- 2nd place -->
            @if (top3()[1]; as p) {
              <div class="podium-step flex flex-col items-center w-1/3">
                <app-avatar [name]="p.display_name" [size]="64" />
                <p class="font-semibold text-sm mt-2 truncate w-full text-center">{{ p.display_name }}</p>
                <p class="text-amber-300 text-xs">{{ p.chips | chipFormat }}</p>
                <div class="podium-glow w-full mt-2 h-24 rounded-t-xl flex items-center justify-center font-display text-3xl"
                  style="background: linear-gradient(180deg, #c0c0c0 0%, #707070 100%);">
                  2
                </div>
              </div>
            }
            <!-- 1st place -->
            @if (top3()[0]; as p) {
              <div class="podium-step flex flex-col items-center w-1/3 -translate-y-2">
                <div class="text-3xl animate-glow">👑</div>
                <app-avatar [name]="p.display_name" [size]="80" />
                <p class="font-semibold mt-2 truncate w-full text-center gold-text">{{ p.display_name }}</p>
                <p class="text-amber-300 text-sm">{{ p.chips | chipFormat }}</p>
                <div class="podium-glow w-full mt-2 h-32 rounded-t-xl flex items-center justify-center font-display text-4xl"
                  style="background: linear-gradient(180deg, #fde58a 0%, #d4af37 60%, #8c6d1f 100%);">
                  1
                </div>
              </div>
            }
            <!-- 3rd place -->
            @if (top3()[2]; as p) {
              <div class="podium-step flex flex-col items-center w-1/3">
                <app-avatar [name]="p.display_name" [size]="56" />
                <p class="font-semibold text-sm mt-2 truncate w-full text-center">{{ p.display_name }}</p>
                <p class="text-amber-300 text-xs">{{ p.chips | chipFormat }}</p>
                <div class="podium-glow w-full mt-2 h-16 rounded-t-xl flex items-center justify-center font-display text-2xl"
                  style="background: linear-gradient(180deg, #cd7f32 0%, #6f4416 100%);">
                  3
                </div>
              </div>
            }
          </div>
        </section>
      }

      <section class="w-full max-w-md ink-card p-4 mb-6">
        <div class="flex items-baseline justify-between mb-3">
          <h2 class="font-display text-xl text-amber-200">Ranking completo</h2>
          @if (totalRebuys() > 0) {
            <span class="text-xs text-red-300">↻ {{ totalRebuys() }} rebuy{{ totalRebuys() > 1 ? 's' : '' }} totales</span>
          }
        </div>
        <ol class="flex flex-col gap-2">
          @for (p of ranking(); track p.id; let i = $index) {
            <li
              class="flex items-center gap-3 p-2 rounded-lg"
              [class]="rowClasses(i)"
              @row
            >
              <span
                class="font-display text-xl w-7 text-center"
                [class]="i < 3 ? 'text-amber-300' : 'text-zinc-500'"
              >{{ i + 1 }}</span>
              <app-avatar [name]="p.display_name" [size]="36" />
              <div class="flex-1 min-w-0">
                <div class="font-semibold truncate">
                  {{ p.display_name }}
                  @if (p.is_eliminated) {
                    <span class="text-[10px] text-red-400 ml-2 uppercase tracking-widest">eliminado</span>
                  }
                </div>
                @if (p.rebuy_count > 0) {
                  <div class="text-[10px] text-red-300/90">↻ {{ p.rebuy_count }} rebuy{{ p.rebuy_count > 1 ? 's' : '' }}</div>
                }
              </div>
              <span class="text-amber-300 font-bold">{{ p.chips | chipFormat }}</span>
            </li>
          }
        </ol>
      </section>

      <button class="btn-gold w-full max-w-md" (click)="goHome()">Volver al inicio</button>
    </div>
  `,
})
export class SummaryComponent implements OnInit {
  protected rooms = inject(RoomService);
  private router = inject(Router);
  private confetti = inject(ConfettiService);

  protected ranking = computed(() =>
    [...this.rooms.players()].sort((a, b) => b.chips - a.chips)
  );
  protected top3 = computed(() => this.ranking().slice(0, 3));
  protected totalRebuys = computed(() =>
    this.rooms.players().reduce((sum, p) => sum + (p.rebuy_count ?? 0), 0)
  );

  ngOnInit() {
    setTimeout(() => this.confetti.burstPodium(), 300);
  }

  rowClasses(i: number): string {
    if (i === 0) return 'bg-amber-500/10 border border-amber-400/40';
    if (i < 3) return 'bg-amber-500/5';
    return '';
  }

  goHome() {
    this.rooms.reset();
    this.router.navigate(['/']);
  }
}
