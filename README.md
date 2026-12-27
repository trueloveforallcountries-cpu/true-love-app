# True Love — Supabase + Cloudflare Pages

This branch is an isolated migration workspace. The production `main` branch and the live Glide app are not changed.

## Frontend build
- Framework: React (Vite)
- Test branch: `cloudflare-pages-setup`
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: repository root
- Node: 22

## Supabase
Configure these Cloudflare Pages build variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Use only the publishable key in browser code. Never expose a service-role key or database password.

Apply SQL migrations to a separate TEST Supabase project first. The new migration defines registrations, likes, matches, payment requests, messages, and row-level security. It does not automatically copy any data from Glide or Neon.

## Important
The branch is not yet ready to deploy. The remaining pages still contain legacy `/app-api` calls and member-name selectors that must be replaced with Supabase queries tied to the verified signed-in user. Owner payment approval and privacy policies must be tested before launch.

Do not merge this branch into `main` or change the live Glide app until the replacement is fully tested and approved.
