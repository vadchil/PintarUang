# Security Notes

## Secrets

- Never commit real values for `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `PINTARUANG_USER_HASH_SALT`.
- Keep real secrets in `.env.local` or deployment environment variables only.
- If a service role key or OpenRouter key was ever copied into a tracked file, rotate it in the provider dashboard.

## Supabase

- Use `SUPABASE_SERVICE_ROLE_KEY` only on the Next.js server.
- Do not expose service role keys with `NEXT_PUBLIC_` variables.
- Keep row level security enabled.
- Do not add permissive anonymous policies for `budget_histories` in production.

## API Protection

- `/api/recommendations` and `/api/history` enforce request size limits and in-memory rate limits.
- Public API errors intentionally avoid returning raw provider or database error details.
- Client-provided user ids are hashed before being stored in Supabase.

## Remaining Production Work

- Replace anonymous client ids with Supabase Auth user ids.
- Move rate limiting to durable storage such as Upstash Redis for multi-instance deployments.
- Tighten CSP by removing `'unsafe-inline'` / `'unsafe-eval'` once a nonce-based setup is added.
