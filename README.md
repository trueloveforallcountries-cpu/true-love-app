# True Love — Cloudflare Pages scaffold

This repository now has a Vite + React entry point and a Cloudflare Pages-compatible static build target.

## Cloudflare Pages build settings

- Framework preset: **React (Vite)** (or None with the same custom values)
- Production branch: `main`
- Root directory: `/` (repository root; leave the advanced root-directory field blank)
- Build command: `npm run build`
- Build output directory: `dist`
- Build environment variable: `NODE_VERSION=22` (or use the current Pages default)

Do not add a DATABASE_URL as a build-time frontend variable. Database credentials belong only in server-side Pages/Worker secrets.

## Important deployment blocker

The exported Glide source imports an authentication module at both `apps/registrations/client/auth` and `apps/registrations/auth`, but neither runtime file is present in this repository. Only Glide-generated source declarations were available in the export. The UI calls `session.get()`, `session.state()`, `signIn()`, and `signOut()`; the Hono API uses the same missing auth integration to protect owner-only registration and payment-approval routes.

A real authentication provider and its server-side verification adapter must be restored/configured before this project can be built and safely deployed. Do not replace this with a permissive mock: that would undermine owner-only access controls. The Hono API also needs to be mounted as a Pages Function/Worker and supplied with a server-side `DATABASE_URL` secret before the application can operate end-to-end.

The build scaffold does not migrate data, connect to the live Glide app, or change Glide in any way. Keep the Glide app untouched until the replacement has been built, authenticated, connected to a separate/test database, and fully tested.
