# CrewCredits — Agent Guide

GitHub for VFX/Film Artists. Invite-only platform where artists claim granular film credits. Cinema dark mode, JWT auth, scrolling theater view with gallery.

---

## Repo & Hosting

- **GitHub**: https://github.com/abrahammeneu/crew-credits-build
- **Live (Replit)**: https://replit.com/@ameneu/Crew-Credits-Build
- **Local path**: `D:\claude\crew-credits-build`

To push changes: `git add . && git commit -m "..." && git push`
Replit auto-deploys from the `main` branch (pull in Replit's Git pane to sync).

---

## Monorepo Structure

```
artifacts/
  api-server/        — Express 5 REST API, port 8080, mounted at /api
  crewcredits/       — React + Vite frontend, port 24482, served at /
  mockup-sandbox/    — Design sandbox (ignore for feature work)
lib/
  db/                — Drizzle ORM schema + migrations (PostgreSQL)
  api-spec/          — openapi.yaml — source of truth for the API contract
  api-zod/           — Generated Zod types (run codegen, don't edit by hand)
  api-client-react/  — Generated React Query hooks + JWT-injecting custom-fetch
scripts/
  src/seed.ts        — Database seed
```

**Package manager**: pnpm workspaces
**Node version**: 24
**TypeScript** throughout. Import Zod as `import { z } from 'zod'` (not `zod/v4`).

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, shadcn/ui |
| Backend | Express 5, TypeScript, esbuild |
| Database | PostgreSQL + Drizzle ORM |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| API contract | OpenAPI 3 → Orval codegen → Zod + React Query |
| Validation | Zod (server) + generated Zod schemas (shared) |

---

## Auth

- Token stored in `localStorage` as `crewcredits_token`
- All API calls inject it via `lib/api-client-react/src/custom-fetch.ts`
- `AuthContext` restores session by calling `GET /api/auth/me` on mount
- Registration is invite-gated (users need a valid invite code)

---

## Database Schema (lib/db/src/schema/)

| Table | Purpose |
|---|---|
| `users` | Artists — specialty, bio, verified, isAdmin flags |
| `projects` | Films — title, studio, genre, releaseYear |
| `credits` | User ↔ Project junction — department, role, contribution, status (pending/verified/rejected) |
| `invites` | Invite codes — sender, status, usedAt |
| `portfolio_items` | Artist works — images/videos/breakdowns, linked to project + character; fields: sceneName, shotCode, sequenceName, filmMinute, isFeatured |
| `work_collaborators` | portfolio_item ↔ user many-to-many with role label |
| `characters` | Per-project character library — name, role, species, description |
| `global_tags` | Platform tag autocomplete — name, category |

---

## Key Commands

```bash
# Typecheck everything
pnpm run typecheck

# Regenerate API Zod types + React Query hooks from openapi.yaml
pnpm --filter @workspace/api-spec run codegen

# Push DB schema changes to Postgres
pnpm --filter @workspace/db run push

# Seed the database with demo data
pnpm --filter @workspace/scripts run seed
```

> **Important**: After changing `lib/api-spec/openapi.yaml`, always run `codegen` before editing frontend files. Never manually edit files in `lib/api-zod/src/generated/` or `lib/api-client-react/src/generated/`.

---

## API Routes (all prefixed `/api`)

### Auth
- `POST /api/auth/register` — invite-gated; body: `{ inviteCode, email, password, name, specialty }`
- `POST /api/auth/login` — returns `{ token, user }`
- `GET  /api/auth/me` — current user (Bearer token required)

### Users
- `GET  /api/users` — list/search artists (`?q=`, `?specialty=`)
- `GET  /api/users/:id` — profile with credits
- `GET  /api/users/:id/credits` — user's credits with project info
- `GET  /api/users/:id/portfolio` — user's portfolio items (with project + character)
- `PATCH /api/users/me/profile` — update own profile (auth)

### Projects
- `GET  /api/projects` — list/search (`?q=`, `?genre=`)
- `GET  /api/projects/featured` — top 6 with ratings
- `GET  /api/projects/:id` — project + all credits
- `GET  /api/projects/:id/gallery` — portfolio items for project (with character + collaborators)
- `GET  /api/projects/:id/characters` — character list
- `POST /api/projects` — create project (auth)

### Credits
- `GET  /api/credits` — list (auth, filterable by status)
- `POST /api/credits` — submit claim (auth)
- `POST /api/credits/:id/approve` — approve (admin)
- `POST /api/credits/:id/reject` — reject (admin)

### Portfolio
- `POST   /api/portfolio` — create item (auth); fields: title, type, mediaUrl, projectId, characterId, tags, isFeatured, sceneName, shotCode, sequenceName, filmMinute
- `PATCH  /api/portfolio/:id` — update (auth, owner)
- `DELETE /api/portfolio/:id` — delete (auth, owner)
- `GET    /api/portfolio/:id/collaborators`
- `POST   /api/portfolio/:id/collaborators` — add collaborator (auth, owner)
- `DELETE /api/portfolio/:id/collaborators/:userId`

### Invites
- `GET  /api/invites` — my codes (auth)
- `POST /api/invites` — generate code (auth)
- `POST /api/invites/validate` — validate code (public)

### Feed & Discovery
- `GET /api/feed` — recent verified credits
- `GET /api/stats` — platform stats
- `GET /api/connections/recommended` — suggested artists
- `GET /api/tags/suggest?q=` — tag autocomplete
- `POST /api/tags` — create global tag (auth)

### Upload
- `POST /api/upload` — multipart; saves to `public/uploads/`; returns `{ urls: ["/api/uploads/..."] }`

---

## Frontend Pages & Routes

| Route | Component | Purpose |
|---|---|---|
| `/` | Home / Feed | Verified credits stream + platform stats sidebar |
| `/explore` | Explore | Tabbed search grid (projects + artists) |
| `/projects/:id` | Theater | 3-tab: Credits (scrolling gold dept headers), Gallery, Map |
| `/profile/:id` | Artist Profile | Bio, specialty, portfolio grid with scene/shot badges |
| `/dashboard` | Dashboard | Submit credit claims, generate invite codes |
| `/admin` | Admin Panel | Approve/reject pending claims |
| `/login` | Login | JWT login form |
| `/register` | Register | 2-step: validate invite code → create profile |

---

## Seed / Test Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@crewcredits.com` | `admin123` |
| Artist | `maya@crewcredits.com` | `password123` |

**Invite code**: `WELCOME2024`

**Seed project IDs**: 1=Dune: Part Two, 2=Avatar: The Way of Water, 3=Top Gun: Maverick, 4=Oppenheimer, 5=Barbie, 6=Godzilla x Kong, 7=The Wild Robot

---

## Coding Conventions

- **Zod imports**: `import { z } from 'zod'` — never `zod/v4`
- **API types**: use generated types from `@workspace/api-zod`, not hand-rolled interfaces
- **API calls**: use generated hooks from `@workspace/api-client-react` — don't call `fetch` directly in components
- **Styling**: Tailwind utility classes + shadcn/ui components (`artifacts/crewcredits/src/components/ui/`)
- **Dark theme**: cinema-style, dark backgrounds, gold/amber accent (`text-amber-400`, `border-amber-500/30`)
- **File uploads**: always go through `POST /api/upload` first, then save the returned URL to portfolio
- **Auth guard**: use `useAuth()` hook from `AuthContext` for protected pages

---

## Do Not Edit (generated files)

- `lib/api-zod/src/generated/` — run `codegen` to regenerate
- `lib/api-client-react/src/generated/` — run `codegen` to regenerate
- `pnpm-lock.yaml` — managed by pnpm
