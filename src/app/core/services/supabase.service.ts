import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient;
  readonly configured: boolean;

  constructor() {
    this.configured = !!environment.supabaseUrl && !!environment.supabaseAnonKey;
    this.client = createClient(
      environment.supabaseUrl || 'https://invalid.supabase.co',
      environment.supabaseAnonKey || 'invalid-anon-key',
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          storageKey: 'rfelt.auth',
        },
        realtime: {
          params: { eventsPerSecond: 20 },
        },
      }
    );
  }
}
