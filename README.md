# Royal Felt — Chip Tracker

Aplicación web Angular 19 para gestionar fichas digitales, apuestas y pot durante una partida de poker presencial. 100% recreativa, sin dinero real, sincronizada en tiempo real entre los teléfonos de los jugadores via Supabase Realtime.

> Stack: **Angular 19 standalone + Signals · Tailwind CSS · @angular/animations · Supabase (auth anónima, Postgres, Realtime) · Vercel SPA**

---

## Setup local

### 1. Dependencias

```bash
npm install
```

### 2. Crear el proyecto Supabase

1. Crea un proyecto nuevo en [supabase.com](https://supabase.com).
2. En **Project Settings → API** copia:
   - `Project URL` → `NG_APP_SUPABASE_URL`
   - `anon public key` → `NG_APP_SUPABASE_ANON_KEY`

   Nunca uses la `service_role` key en el frontend.

3. En **Authentication → Providers → Anonymous Sign-Ins**, actívalo.

4. En **SQL Editor → New Query**, pega y ejecuta el contenido de
   [`supabase/migrations/20260101000000_init.sql`](supabase/migrations/20260101000000_init.sql).
   Esto crea las tablas `rooms`, `players`, `hands`, `bets`, los índices,
   las funciones helper (`is_room_member`, `is_room_host`) y todas las
   políticas RLS. También añade las cuatro tablas a la publicación
   `supabase_realtime` para que Realtime las propague.

5. (Opcional) En **Database → Replication**, verifica que las cuatro
   tablas aparezcan habilitadas para Realtime.

### 3. Variables de entorno

Crea un `.env.local` o exporta las variables en tu shell:

```bash
export NG_APP_SUPABASE_URL="https://<proyecto>.supabase.co"
export NG_APP_SUPABASE_ANON_KEY="eyJhbGciOi..."
```

El script `scripts/set-env.js` se ejecuta automáticamente antes del build
(`prebuild` y `vercel-build`) y reescribe `src/environments/environment.ts`
y `environment.prod.ts` con esos valores. Para desarrollo local también
puedes escribir los valores directamente en `src/environments/environment.ts`.

### 4. Arrancar

```bash
node scripts/set-env.js   # solo si exportaste las variables
npm start                 # ng serve --host 0.0.0.0
```

Abre `http://localhost:4200` en varios dispositivos / pestañas para simular
varios jugadores.

---

## Cómo funciona

### Flujo

1. **Home**: cualquiera crea una sala (genera un código de 6 dígitos) o se
   une con un código y un nombre. La auth es anónima — Supabase emite un
   `auth.uid()` estable por dispositivo.
2. **Lobby** (`status = waiting`): muestra la lista de jugadores con sus
   asientos. Solo el host ve **Iniciar partida**.
3. **Mesa** (`status = playing`): mesa ovalada con tapete verde, jugadores
   alrededor, pot al centro. Cada jugador tiene un panel de acciones cuando
   le toca: **Check / Bet / Call / Raise / Fold**. El host tiene un panel
   adicional: **Cerrar mano**, **Nueva mano**, **Rebuy**, **Terminar sesión**.
4. **Summary** (`status = ended`): podio dorado para el top 3 + ranking
   completo, con confeti al entrar.

### Lógica de turnos

Implementada en `RoomService.recomputeTurn()`. Avanza por `seat_number`
ascendente, saltando jugadores eliminados o que hayan hecho `fold`. Da
prioridad a:

1. Cualquiera que aún no haya actuado en esta mano.
2. Cualquiera cuya contribución total sea inferior a la apuesta máxima.

Cuando ningún jugador cumple esos criterios, el host puede **Cerrar mano**.
La transferencia del pot al ganador es atómica desde el cliente: actualiza
chips del ganador, marca `hands.status = completed` con `winner_id`, y
marca como `is_eliminated` a quien quedó con 0 fichas.

### Apuestas optimistas

`RoomService.submitAction()` aplica el cambio en local (`bets`,
`players.chips`, `hands.pot`) **antes** de hacer el insert/update en
Supabase. Si el servidor responde con error, hace rollback al snapshot
previo. Las inserciones que llegan luego por Realtime se deduplican contra
las filas temporales optimistas (matched por player+action+amount).

### Realtime

`RealtimeService` se suscribe a un único canal `room:{id}` con cuatro
filtros `postgres_changes` (`rooms`, `players`, `hands`, `bets`). Si el
canal cae (`CLOSED`, `CHANNEL_ERROR`, `TIMED_OUT`), reconecta con backoff
de 1.5s. La suscripción se monta en `roomGuard` cuando se entra a una ruta
de sala, y se libera al volver al home (`RoomService.reset()`).

### RLS — políticas clave

- `rooms`: lectura para cualquier autenticado (necesario para el join por
  código). `INSERT` exige `host_id = auth.uid()`. `UPDATE`/`DELETE` solo el
  host.
- `players`: cada jugador inserta su propia fila (`user_id = auth.uid()`);
  el host puede actualizar/eliminar a cualquiera de su sala.
- `hands`: lectura para miembros, `INSERT`/`UPDATE` solo el host.
- `bets`: lectura para miembros, `INSERT` por el dueño del jugador o el
  host.

---

## Deploy a Vercel

### Opción A — Via Vercel CLI

```bash
npm i -g vercel
vercel link
vercel env add NG_APP_SUPABASE_URL
vercel env add NG_APP_SUPABASE_ANON_KEY
vercel --prod
```

### Opción B — Importar el repo desde dashboard

1. Push del repo a GitHub.
2. En vercel.com, **Add New Project → Import** del repo.
3. Framework preset: **Other** (`vercel.json` ya define todo).
4. **Environment Variables**: añade `NG_APP_SUPABASE_URL` y
   `NG_APP_SUPABASE_ANON_KEY`.
5. Deploy.

`vercel.json` ya configura:
- `buildCommand`: `npm run vercel-build` (corre `set-env.js` y luego
  `ng build --configuration production`).
- `outputDirectory`: `dist/poker-chip-tracker/browser`.
- `rewrites`: redirige todas las rutas a `/index.html` (SPA).
- `headers`: cache largo para assets con hash.

---

## Estructura

```
src/
  app/
    core/
      services/   supabase, auth, room, realtime, toast
      guards/     room.guard
    shared/
      components/ chip, chip-stack, avatar, modal, toast-host, confetti.service
      pipes/      chip-format
    features/
      home/       Crear / unirse a sala
      lobby/      Lista de jugadores antes de jugar
      table/      Mesa ovalada + acciones + panel host
      summary/    Podio + ranking final
    models/       room, player, hand, bet
  environments/   environment.ts (sobreescrito en build)
  styles/         casino.scss (paleta, keyframes, texturas)
supabase/
  migrations/     SQL de tablas, índices, RLS y publicación realtime
scripts/
  set-env.js      Inyecta credenciales en environment.ts antes del build
```

---

## Notas de diseño

- Paleta: tapete `#0a5c36`, dorado `#d4af37`, ink `#0b0b0d`, carmín `#b91c1c`.
- Tipografía: Playfair Display (títulos) + Inter (UI), cargados desde Google Fonts.
- **Mobile-first**: la mesa ovalada está dimensionada en `aspect-ratio: 9/14`
  para verse perfecto en vertical en un teléfono.
- Las animaciones usan `@angular/animations` (deal con stagger, count-up del
  pot, fly-to-pot al apostar, fly-to-winner al cerrar) + `canvas-confetti`
  para el burst dorado/rojo del ganador y el podio.
- Solo recreativo. Sin dinero real. Sin pagos.
