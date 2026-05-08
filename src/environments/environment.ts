// This file is overwritten at build time by `scripts/set-env.js` when
// the env vars NG_APP_SUPABASE_URL and NG_APP_SUPABASE_ANON_KEY are set
// (e.g. on Vercel). For local dev, fill in the values manually below.

export const environment = {
  production: false,
  supabaseUrl: 'https://vwsqldyyfcbsfufjvxjf.supabase.co',
  supabaseAnonKey: 'sb_publishable_fI8DWHcFAni0o85sDnq-hA_Q_RfBlMh',
};
