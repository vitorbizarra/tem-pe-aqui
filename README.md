# Tem Pé Aqui

Open, free website where anyone records **where a plant is growing**, so other people can find the nearest one. It covers rue, boldo, pitanga, ora-pro-nóbis, PANC, plants used in teas and religious practice, and more.

"Tem pé aqui" is Brazilian Portuguese for "there's a plant right here". The site is in Brazilian Portuguese; the code, commits and comments are in English.

- **Stack**: Next.js 16 (App Router) + React 19 + TypeScript, Supabase (Postgres + PostGIS, Auth with Google, Storage), Leaflet + OpenStreetMap, Tailwind CSS 4.
- **Runs on free tiers only**: Vercel Hobby + Supabase Free.
- **Installable** as a PWA on phones.

## Screenshots

On a phone: the map, the plants near you, search by name and use, and a plant's details opened on the map.

<p>
  <img src="docs/screenshots/01-map-phone.png" alt="Map around Praça da Sé with plant pins, a search button and a locate button" width="200">
  <img src="docs/screenshots/02-nearby-phone.png" alt="List of the plants nearest to the user, with distances" width="200">
  <img src="docs/screenshots/03-search-phone.png" alt="Search panel with Arruda picked and the Medicinal use selected" width="200">
  <img src="docs/screenshots/04-plant-details-phone.png" alt="Details of a rue plant under the map, with a directions button" width="200">
</p>

On a computer: search, uses and the nearby list in the sidebar; a plant's details.

<p>
  <img src="docs/screenshots/05-map-desktop.png" alt="Desktop map with the search, use filters and nearby list in a sidebar" width="410">
  <img src="docs/screenshots/06-plant-details-desktop.png" alt="Desktop view with a plant's details in the sidebar" width="410">
</p>

Signed in: registering a plant (species, then location), the account menu and the admin review of species suggestions.

<p>
  <img src="docs/screenshots/07-register-plant-phone.png" alt="Registration step 1: picking the species" width="200">
  <img src="docs/screenshots/08-register-location-phone.png" alt="Registration step 2: placing the pin on the map" width="200">
  <img src="docs/screenshots/09-account-menu-phone.png" alt="Account menu with My plants, Administration and Sign out" width="200">
  <img src="docs/screenshots/10-admin-suggestions-phone.png" alt="Admin page with a species suggestion, a similar-species warning and edit, approve and reject buttons" width="200">
</p>

The people and species suggestion shown are fictional test data.

## Features

**Anyone, no account needed**

- Map of every registered plant, loaded for the visible area.
- **Near me**: the closest plants, with distance, from the browser's location. The location is used once and is never sent to or stored on the server.
- Search by species with typo-tolerant matching on popular names, regional names and scientific names (e.g. `boldo`, `bolde`, `Plectranthus`). Filter by use: tea, seasoning, PANC, fruit, medicinal, religious use, ornamental.
- Tapping a pin opens the plant's details on the map itself: photos (with a zoomable viewer), last confirmation, whether it is on private property, and notes.
- **Directions** in one button, opening the phone's own map app (`geo:` on Android, Apple Maps on iOS, Google Maps elsewhere).

**Signed in with Google**

- **Register a plant** in three steps: species, location (GPS or by moving the map) and 1–3 photos. The person chooses **exact** or **approximate** location and can mark it as private property.
- **My plants**: edit the location, precision and notes of their own plants, or remove them.
- **Confirm or report** a plant: "still here", "not found", "wrong species".
- **Suggest a species** that is missing from the list.

**Community rules, enforced in the database**

| status         | when                                        | on the map |
| -------------- | ------------------------------------------- | ---------- |
| `active`       | registered, or confirmed again              | green pin  |
| `uncertain`    | 3 different people reported "not found"     | grey pin   |
| `under_review` | 3 different people reported "wrong species" | hidden     |
| `removed`      | removed by its owner or by an admin         | hidden     |

Each person can send one report of each kind per plant every 24 hours, and upload at most 20 photos every 24 hours.

**Admins** (`/admin`)

- Overview with counts.
- Review queue for plants under review: keep, change the species, or remove.
- Species suggestions: edit, approve or reject, with a warning when a similar species already exists.

## Privacy

- The **exact location** of a plant can only be read by the person who registered it and by admins. Row level security on the table and security definer functions guarantee this, not the UI.
- Everyone else gets a **public point**. For "approximate" plants it is drawn once, 100–250 m away from the real spot, so repeated requests cannot average it out.
- **Photos** are resized to at most 1200 px and re-encoded to WebP in the browser before upload, which drops EXIF data (including GPS).
- The visitor's own location ("near me", "use my location") stays in the browser.
- Profiles keep only a display name and avatar from Google; email addresses are never shown on the site.

## Quick start

Requirements: Node.js 20+ (CI uses 24) and Docker Desktop running.

```bash
npm install
cp .env.example .env     # fill in the values from `npx supabase status`
npm run db:start         # local Postgres, Auth and Storage, with species and sample plants
npm run dev              # http://localhost:3000 (use localhost, not 127.0.0.1)
```

The sample plants live around central São Paulo (Praça da Sé), so "near me" works if the browser's location is simulated there.

### Environment variables

| variable                                                                           | used by                 | where to get it                                                                     |
| ---------------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                                                         | app                     | `npx supabase status` (API URL), or Supabase > Project Settings > API in prod       |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                                             | app                     | `npx supabase status` (publishable key), or Supabase > API Keys in prod             |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | local Supabase CLI only | a Google Cloud OAuth client with redirect `http://127.0.0.1:54321/auth/v1/callback` |

The app never uses a service role key. `.env` is git-ignored: never commit real values.

### Becoming an admin locally

Sign in once, then promote your profile in the database (Supabase Studio at http://127.0.0.1:54323, SQL editor):

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

There is intentionally no UI for this.

## Scripts

| script                                        | what it does                                          |
| --------------------------------------------- | ----------------------------------------------------- |
| `npm run dev` / `build` / `start`             | Next.js                                               |
| `npm run lint` / `typecheck` / `format:check` | code quality (ESLint, TypeScript, Prettier)           |
| `npm run format`                              | format everything with Prettier                       |
| `npm test` / `test:watch`                     | unit tests (Vitest)                                   |
| `npm run db:start` / `db:stop` / `db:reset`   | local Supabase (reset reapplies migrations and seeds) |
| `npm run db:test`                             | database tests (pgTAP)                                |
| `npm run db:types`                            | regenerate `src/types/database.ts`                    |
| `npm run icons`                               | regenerate the PWA icons from `assets/icon.svg`       |

## Project layout

```
src/
  app/                 routes (see below)
  components/          UI by area: map, plant, search, registration, photos, community, admin, auth, layout
  lib/                 logic with unit tests next to the code: geo, images, validation, plants, admin…
  types/database.ts    generated Supabase types
supabase/
  migrations/          schema, row level security, triggers and RPC functions
  tests/database/      pgTAP tests
  seed.sql             species, names and uses (runs in production too)
  seed.dev.sql         fake plants for local use only
public/icons, assets/  PWA icons and their source
docs/screenshots/      images used in this README
```

### Routes

URLs are in Portuguese, like the rest of the site.

| URL                | page                                                    |
| ------------------ | ------------------------------------------------------- |
| `/`                | map, search and nearby list; `?pe=<id>` opens a plant   |
| `/pe/<id>`         | permanent link to a plant (redirects to `/?pe=<id>`)    |
| `/cadastrar`       | register a plant                                        |
| `/meus-pes`        | my plants; `/meus-pes/<id>/editar` edits one            |
| `/sugerir-especie` | suggest a species                                       |
| `/entrar`          | sign in with Google                                     |
| `/admin`           | admin overview; `/admin/revisao` and `/admin/sugestoes` |

### Data model

| table                  | holds                                                                    |
| ---------------------- | ------------------------------------------------------------------------ |
| `profiles`             | display name, avatar and role (`user` or `admin`) for each account       |
| `species`              | species, approved or pending suggestion                                  |
| `species_names`        | every searchable name: main, scientific and regional aliases             |
| `tags`, `species_tags` | uses (tea, seasoning, PANC…) and which species have them                 |
| `plants`               | each plant: species, exact and public location, precision, status, notes |
| `plant_photos`         | 1–3 photos per plant, stored in a Supabase Storage bucket                |
| `plant_reports`        | confirmations and reports, which drive the plant's status                |

Most writes go through RPC functions (`create_plant`, `suggest_species`, `resolve_plant_review`, `review_species`…) that validate input and return error messages in Portuguese, ready to show on screen. Owners edit their own plants with a plain update, limited by row level security and triggers (the species and status cannot be changed that way, except to mark the plant removed).

## Testing

- **Unit tests** (Vitest): validation, geo helpers, zoom math, formatting, map links.
- **Database tests** (pgTAP, `npm run db:test`): location privacy for every role, species search, plant creation and editing, nearby and map-area queries, reports and status changes, Storage rules, admin tools.
- **CI** (GitHub Actions) runs lint, typecheck, format check, unit tests, the production build and the database tests on every pull request and on pushes to `main` and `develop`.

## Deploy

1. Create a Supabase project (Free plan), link it with `npx supabase link`, then apply migrations with `npx supabase db push` and run `supabase/seed.sql`. Do **not** run `seed.dev.sql` in production.
2. Create a Google OAuth client for production with the redirect `https://<project-ref>.supabase.co/auth/v1/callback`, enable Google under Supabase > Authentication, and set the site URL and redirect URLs to the production domain.
3. Import the repository in Vercel (Hobby), set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and use `main` as the production branch.
4. Sign in on the live site and promote the first admin with the SQL above.

The Supabase Free plan pauses a project after 7 days without traffic.

## Contributing

- Git flow: `main` holds releases, tagged `vX.Y.Z`; `develop` is for integration; work happens on `feature/*` branches merged with `--no-ff`; urgent fixes go on `hotfix/*`.
- Commits are atomic and follow Conventional Commits in English (`feat: …`, `fix: …`, `test: …`).
- Before merging: `npm run lint`, `npm run typecheck`, `npm run format:check`, `npm test` and `npm run db:test` must pass.
- Everything a visitor reads is in Brazilian Portuguese; everything else is in English.

The rest of the project documentation (architecture, decisions, setup notes) lives in the maintainer's notes, in Portuguese.
