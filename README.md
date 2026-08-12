# GanokoHub (BoxHub)

App del box: WOD del día, scoreboard, PRs, comunidad, asistencia y panel de coach.

Stack: **Svelte 5 + Vite + TypeScript + Supabase + Gemini**.

## Requisitos

- Node.js 20+
- Proyecto en [Supabase](https://supabase.com)
- (Opcional) API key de [Google AI Studio](https://aistudio.google.com/apikey) para resúmenes de WOD

## Setup

```bash
npm install
cp .env.example .env.local
```

Completa `.env.local`:

```bash
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
GEMINI_API_KEY=tu_clave
```

### Supabase

1. Crea un proyecto en Supabase.
2. Ejecuta el SQL de [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) en el SQL Editor (o `supabase db push` si usas CLI).
3. Auth → Providers → habilita **Google**.
4. Auth → URL Configuration → Site URL / Redirect: `http://localhost:3000`.

## Desarrollo

```bash
npm run dev
```

Abre **http://localhost:3000** (usa `localhost`, no `127.0.0.1`).

Otros scripts:

- `npm run build` — build de producción
- `npm run preview` — preview del build
- `npm run lint` — typecheck
- `npm start` — sirve `dist/` con Express

## Roles

- `athlete` por defecto
- `coach` si el email es `luis.zaldivar98@gmail.com` (o si actualizas `profiles.role`)
