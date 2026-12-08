# Tem Pé Aqui

Open, free website where anyone records **where a plant is growing** (rue, boldo, pitanga, ora-pro-nóbis…) so other people can find the nearest one. The site is in Brazilian Portuguese; the code is in English.

- **Stack**: Next.js 16 (App Router) + React 19 + TypeScript, Supabase (Postgres + PostGIS, Auth with Google, Storage), Leaflet + OpenStreetMap, Tailwind CSS 4.
- **Runs on free tiers only**: Vercel Hobby + Supabase Free.

## Quick start

Requirements: Node.js 20+ and Docker Desktop running.

```bash
npm install
cp .env.example .env     # fill in the values from `npx supabase status`
npm run db:start         # local Postgres, Auth and Storage, with sample plants
npm run dev              # http://localhost:3000 (use localhost, not 127.0.0.1)
```

Google sign-in locally needs an OAuth client; see the comments in `.env.example`.

## Scripts

| script                                        | what it does                       |
| --------------------------------------------- | ---------------------------------- |
| `npm run dev` / `build` / `start`             | Next.js                            |
| `npm run lint` / `typecheck` / `format:check` | code quality                       |
| `npm test`                                    | unit tests (Vitest)                |
| `npm run db:start` / `db:stop` / `db:reset`   | local Supabase                     |
| `npm run db:test`                             | database tests (pgTAP)             |
| `npm run db:types`                            | regenerate `src/types/database.ts` |

## Layout

- `src/app` — routes (URLs in Portuguese: `/cadastrar`, `/pe/[id]`, `/meus-pes`, `/admin`…)
- `src/components`, `src/lib` — UI and logic, with unit tests next to the code
- `supabase/migrations` — schema, row level security and RPC functions
- `supabase/tests/database` — pgTAP tests (location privacy, search, moderation…)
- `supabase/seed.sql` — species list; `seed.dev.sql` — fake plants for **local use only**

## Privacy

The exact location of a plant is only readable by the person who registered it (and admins). Everyone else gets a public point, which for "approximate" plants is drawn 100–250 m away from the real one. Photos are re-encoded in the browser without EXIF. Details are in the project docs.

## Docs and workflow

Project documentation (architecture, data model, decisions, setup and deploy) lives in the maintainer's notes, in Portuguese. Git flow: `main` (releases, tagged `vX.Y.Z`) and `develop`; work happens on `feature/*` branches; commits are atomic and follow Conventional Commits in English.
