import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChipComponent } from '../../shared/components/chip.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { AuthService } from '../../core/services/auth.service';
import { RoomService } from '../../core/services/room.service';
import { ToastService } from '../../core/services/toast.service';
import { SupabaseService } from '../../core/services/supabase.service';

type Mode = 'create' | 'join' | null;

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, ChipComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-dvh felt-bg flex flex-col items-center justify-center px-6 py-10 relative overflow-hidden">
      <div class="absolute inset-0 pointer-events-none opacity-30">
        <div class="absolute -top-40 -left-20 w-96 h-96 rounded-full" style="background: radial-gradient(closest-side, rgba(212,175,55,.4), transparent);"></div>
        <div class="absolute -bottom-40 -right-20 w-96 h-96 rounded-full" style="background: radial-gradient(closest-side, rgba(185,28,28,.35), transparent);"></div>
      </div>

      <div class="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        <div class="flex items-center gap-3 mb-2 animate-glow">
          <app-chip [value]="500" [size]="64" />
          <app-chip [value]="100" [size]="80" />
          <app-chip [value]="25" [size]="64" />
        </div>
        <h1 class="font-display text-5xl sm:text-6xl gold-text mt-4 tracking-tight">Royal Felt</h1>
        <p class="text-zinc-300 mt-2 text-sm sm:text-base">Chip tracker presencial · sin dinero, todo el estilo.</p>

        @if (!supabase.configured) {
          <div class="mt-6 ink-card p-4 text-sm text-amber-300 max-w-sm">
            <p class="font-semibold mb-1">Supabase no configurado</p>
            <p class="text-zinc-300">Define <code class="text-amber-200">NG_APP_SUPABASE_URL</code> y <code class="text-amber-200">NG_APP_SUPABASE_ANON_KEY</code> antes de jugar. Mira el README.</p>
          </div>
        }

        <div class="mt-8 w-full flex flex-col gap-3">
          <button class="btn-gold text-lg" (click)="mode.set('create')">
            Crear sala
          </button>
          <button class="btn-ghost text-lg" (click)="mode.set('join')">
            Unirse a sala
          </button>
        </div>

        <p class="mt-10 text-xs text-zinc-500">Solo recreativo. Sin dinero real. Sin pagos.</p>
      </div>
    </div>

    @if (mode() === 'create') {
      <app-modal title="Crear sala" (closed)="closeModal()">
        <form (ngSubmit)="onCreate()" class="flex flex-col gap-4">
          <label class="block">
            <span class="text-sm text-zinc-400 mb-1 block">Nombre de la sala</span>
            <input class="input-casino" maxlength="40" [(ngModel)]="roomName" name="roomName" required autofocus />
          </label>
          <label class="block">
            <span class="text-sm text-zinc-400 mb-1 block">Tu nombre</span>
            <input class="input-casino" maxlength="20" [(ngModel)]="displayName" name="displayName" required />
          </label>
          <label class="block">
            <span class="text-sm text-zinc-400 mb-1 block">Fichas iniciales</span>
            <input type="number" min="100" max="1000000" step="100" class="input-casino"
              [(ngModel)]="initialChips" name="initialChips" required />
          </label>
          <label class="flex items-center gap-3 cursor-pointer select-none">
            <input type="checkbox" [(ngModel)]="allowRebuy" name="allowRebuy" class="w-5 h-5 accent-amber-500" />
            <span class="text-zinc-200">Permitir rebuy</span>
          </label>
          <button type="submit" class="btn-gold mt-2" [disabled]="loading()">
            {{ loading() ? 'Creando…' : 'Crear sala' }}
          </button>
        </form>
      </app-modal>
    }

    @if (mode() === 'join') {
      <app-modal title="Unirse a sala" (closed)="closeModal()">
        <form (ngSubmit)="onJoin()" class="flex flex-col gap-4">
          <label class="block">
            <span class="text-sm text-zinc-400 mb-1 block">Código de la sala</span>
            <input
              class="input-casino code-display text-center text-2xl"
              maxlength="6" inputmode="numeric" pattern="[0-9]*"
              [(ngModel)]="joinCode" name="joinCode" required autofocus
            />
          </label>
          <label class="block">
            <span class="text-sm text-zinc-400 mb-1 block">Tu nombre</span>
            <input class="input-casino" maxlength="20" [(ngModel)]="displayName" name="displayName" required />
          </label>
          <button type="submit" class="btn-gold mt-2" [disabled]="loading()">
            {{ loading() ? 'Entrando…' : 'Unirme' }}
          </button>
        </form>
      </app-modal>
    }
  `,
})
export class HomeComponent {
  private auth = inject(AuthService);
  private rooms = inject(RoomService);
  private toasts = inject(ToastService);
  private router = inject(Router);
  protected supabase = inject(SupabaseService);

  protected mode = signal<Mode>(null);
  protected loading = signal(false);

  protected roomName = '';
  protected displayName = '';
  protected initialChips = 1000;
  protected allowRebuy = true;
  protected joinCode = '';

  closeModal() {
    if (!this.loading()) this.mode.set(null);
  }

  async onCreate() {
    if (!this.supabase.configured) {
      this.toasts.error('Configura Supabase primero');
      return;
    }
    if (!this.roomName.trim() || !this.displayName.trim() || this.initialChips < 1) return;
    this.loading.set(true);
    try {
      await this.auth.ensureSession();
      const room = await this.rooms.createRoom({
        name: this.roomName.trim(),
        initial_chips: this.initialChips,
        allow_rebuy: this.allowRebuy,
        host_display_name: this.displayName.trim(),
      });
      this.router.navigate(['/lobby', room.id]);
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo crear la sala');
    } finally {
      this.loading.set(false);
    }
  }

  async onJoin() {
    if (!this.supabase.configured) {
      this.toasts.error('Configura Supabase primero');
      return;
    }
    const code = this.joinCode.trim();
    if (code.length !== 6 || !this.displayName.trim()) {
      this.toasts.error('Código de 6 dígitos y tu nombre');
      return;
    }
    this.loading.set(true);
    try {
      await this.auth.ensureSession();
      const room = await this.rooms.joinByCode(code, this.displayName.trim());
      const target = room.status === 'waiting' ? '/lobby' : room.status === 'ended' ? '/summary' : '/table';
      this.router.navigate([target, room.id]);
    } catch (e: any) {
      this.toasts.error(e?.message ?? 'No se pudo unir');
    } finally {
      this.loading.set(false);
    }
  }
}
