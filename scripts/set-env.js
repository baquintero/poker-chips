#!/usr/bin/env node
/* Writes Supabase credentials from env vars into the Angular environment
   files at build time. Used by the `prebuild` npm script and by Vercel. */

const fs = require('fs');
const path = require('path');

const url = process.env.NG_APP_SUPABASE_URL || '';
const anon = process.env.NG_APP_SUPABASE_ANON_KEY || '';

const targets = [
  { file: 'src/environments/environment.ts', production: false },
  { file: 'src/environments/environment.prod.ts', production: true },
];

if (!url || !anon) {
  console.warn(
    '[set-env] NG_APP_SUPABASE_URL or NG_APP_SUPABASE_ANON_KEY missing — environment files left untouched.'
  );
  process.exit(0);
}

for (const t of targets) {
  const out = `export const environment = {
  production: ${t.production},
  supabaseUrl: ${JSON.stringify(url)},
  supabaseAnonKey: ${JSON.stringify(anon)},
};
`;
  fs.writeFileSync(path.resolve(t.file), out, 'utf8');
  console.log(`[set-env] wrote ${t.file}`);
}
