# CrewCredits

## Overview

GitHub for VFX/Film Artists — invite-only platform where artists claim granular film credits. Cinema dark mode, JWT auth, scrolling theater view with gallery.

**pnpm workspace monorepo** using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **Frontend**: React + Vite (artifact: `crewcredits`, path `/`)
- **Backend**: Express 5 (artifact: `api-server`, path `/api`)
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: JWT (jsonwebtoken) + bcryptjs — token stored in localStorage as `crewcredits_token`
- **Validation**: Zod (import from `zod`, not `zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- **Build**: esbuild

## Architecture

```
artifacts/
  api-server/        — Express 5 API, port 8080, served at /api
  crewcredits/       — React+Vite frontend, port 24482, served at /
lib/
  db/                — Drizzle schema + migrations (users, projects, credits, invites, portfolio, relations)
  api-spec/          — OpenAPI spec source of truth
  api-zod/           — Generated Zod schemas from OpenAPI
  api-client-react/  — Generated React Query hooks + custom-fetch with JWT injection
scripts/
  src/seed.ts        — Database seed script
```

## Key Features

- **Home feed** — verified credits activity stream with platform stats sidebar
- **Explore** — searchable grid of projects and artists (tabbed)
- **Theater view** (`/projects/:id`) — 3-tab cinematic view: Credits (scrolling gold dept headers), Gallery (portfolio grid with character/category filters + full-screen overlay), Map (department org chart)
- **Artist profile** (`/profile/:id`) — bio, specialty, portfolio grid with scene/shot hover badges, verified/pending credits
- **Dashboard** (`/dashboard`) — submit credit claims, generate invite codes
- **Admin panel** (`/admin`) — approve/reject pending credit claims
- **Auth** — login, invite-gated registration (2-step: validate code → create profile)
- **Upload Modal** — multi-file upload with scene/shot/collaborator metadata per item when a project is linked

## Auth Flow

- JWT stored in `localStorage` as `crewcredits_token`
- `AuthContext` fetches `/api/auth/me` on mount to restore session
- `custom-fetch.ts` reads token from localStorage automatically for all API calls
- Registration requires a valid invite code (invite-only beta)

## Database

- `users` — artists with specialty, bio, verified/admin flags
- `projects` — films with title, studio, genre, releaseYear
- `credits` — junction table: user+project with department, role, contribution, status (pending/verified/rejected)
- `invites` — invite codes with sender, status, usedAt
- `portfolio_items` — artist portfolio works: images, videos, breakdowns, personal; linked to project + character; includes sceneName, shotCode, sequenceName, filmMinute
- `work_collaborators` — many-to-many: portfolio_item ↔ user (collaborator role label)
- `characters` — per-project character library (name, role, species, description)
- `global_tags` — platform-wide tag autocomplete (name, category)

## Seed Accounts

- **Admin**: `admin@crewcredits.com` / `admin123`
- **Artist**: `maya@crewcredits.com` / `password123`
- **Invite code**: `WELCOME2024`
- **Project IDs**: 1=Dune:Part Two, 2=Avatar:The Way of Water, 3=Top Gun:Maverick, 4=Oppenheimer, 5=Barbie, 6=Godzilla x Kong, 7=The Wild Robot

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/scripts run seed` — seed database

## Routes (API server, prefix /api)

- `POST /api/auth/register` — invite-gated registration
- `POST /api/auth/login` — returns JWT + user
- `GET /api/auth/me` — current user (requires Bearer token)
- `GET /api/users` — list/search artists
- `GET /api/users/:id` — artist profile with credits
- `GET /api/users/:id/credits` — artist's credits with project info
- `PATCH /api/users/me/profile` — update own profile
- `GET /api/projects` — list/search projects
- `GET /api/projects/featured` — top 6 projects with ratings
- `GET /api/projects/:id` — project with all credits
- `GET /api/projects/:id/gallery` — portfolio items for a project (with character + collaborator relations)
- `POST /api/projects` — create project (auth)
- `GET /api/credits` — list credits (auth, filterable by status)
- `POST /api/credits` — submit credit claim (auth)
- `POST /api/credits/:id/approve` — approve credit (admin)
- `POST /api/credits/:id/reject` — reject credit (admin)
- `GET /api/invites` — my invite codes (auth)
- `POST /api/invites` — generate invite code (auth)
- `POST /api/invites/validate` — validate invite code (public)
- `GET /api/feed` — recent verified credits
- `GET /api/stats` — platform stats
- `GET /api/connections/recommended` — recommended artists
- `GET /api/users/:id/portfolio` — artist's portfolio items (with project + character)
- `POST /api/portfolio` — create portfolio item (auth); accepts title, type, mediaUrl, projectId, characterId, tags, isFeatured, sceneName, shotCode, sequenceName, filmMinute
- `PATCH /api/portfolio/:id` — update portfolio item (auth, owner only)
- `DELETE /api/portfolio/:id` — delete portfolio item (auth, owner only)
- `GET /api/portfolio/:id/collaborators` — list collaborators on a portfolio item
- `POST /api/portfolio/:id/collaborators` — add collaborator (auth, owner only)
- `DELETE /api/portfolio/:id/collaborators/:userId` — remove collaborator (auth, owner only)
- `GET /api/projects/:id/characters` — character list for a project
- `GET /api/tags/suggest?q=` — tag autocomplete from global_tags
- `POST /api/tags` — create a new global tag (auth)
- `POST /api/upload` — multipart file upload; saves to public/uploads/; returns { urls: ["/api/uploads/..."] }
