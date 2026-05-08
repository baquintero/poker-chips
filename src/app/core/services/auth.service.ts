import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private supabase = inject(SupabaseService);
  readonly userId = signal<string | null>(null);
  private ready: Promise<string> | null = null;

  /**
   * Returns a stable anonymous user id, signing in if needed.
   * Cached so concurrent callers share a single in-flight session.
   */
  ensureSession(): Promise<string> {
    if (this.ready) return this.ready;
    this.ready = this.bootstrap();
    return this.ready;
  }

  private async bootstrap(): Promise<string> {
    const { data: sessionData } = await this.supabase.client.auth.getSession();
    if (sessionData.session?.user?.id) {
      this.userId.set(sessionData.session.user.id);
      return sessionData.session.user.id;
    }
    const { data, error } = await this.supabase.client.auth.signInAnonymously();
    if (error || !data.user) throw error ?? new Error('Anonymous sign-in failed');
    this.userId.set(data.user.id);
    return data.user.id;
  }
}
