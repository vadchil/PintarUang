# PintarUang

PintarUang is a mobile-first budgeting app that turns a nominal budget and a short survey into a readable allocation plan. It includes AI recommendations, editable category sliders, history storage, and share/download actions.

## Features

- Next.js App Router with TypeScript and Tailwind CSS
- Mobile-first landing, survey wizard, loading state, and results dashboard
- Server-side AI recommendation endpoint with validation, rate limiting, and safe public errors
- Supabase-backed history endpoint with local-device fallback in the UI
- SEO metadata, Open Graph image, manifest, robots, and sitemap
- Security headers configured in `next.config.ts`

## Getting Started

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Fill the required values in `.env.local`:

```bash
OPENROUTER_API_KEY=replace-with-openrouter-api-key
OPENROUTER_MODELS=z-ai/glm-4.5-air:free,openai/gpt-oss-120b:free
OPENROUTER_SITE_URL=http://localhost:3000
OPENROUTER_SITE_NAME=PintarUang
NEXT_PUBLIC_SITE_URL=http://localhost:3000

SUPABASE_URL=replace-with-supabase-project-url
SUPABASE_SERVICE_ROLE_KEY=replace-with-supabase-service-role-key
PINTARUANG_USER_HASH_SALT=replace-with-long-random-secret
```

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Production Deploy

For Vercel or another Next.js host, set these environment variables in the hosting dashboard:

- `OPENROUTER_API_KEY`
- `OPENROUTER_MODELS`
- `OPENROUTER_SITE_URL`
- `OPENROUTER_SITE_NAME`
- `NEXT_PUBLIC_SITE_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PINTARUANG_USER_HASH_SALT`

Set `NEXT_PUBLIC_SITE_URL` and `OPENROUTER_SITE_URL` to the final public domain, for example `https://your-domain.com`.

## Supabase

Run the SQL in `supabase_schema.sql` in your Supabase project before enabling online history storage.

Keep `SUPABASE_SERVICE_ROLE_KEY` server-side only. Do not expose it with a `NEXT_PUBLIC_` prefix.

## Quality Checks

Before pushing or deploying:

```bash
npm run lint
npm run build
```

## Security

Real secrets must stay in `.env.local` or deployment environment variables. `.env.local` is ignored by Git. If a real provider key was ever committed or shared publicly, rotate it in the provider dashboard.
