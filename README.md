# Ed-Tech Platform — Frontend

React + TypeScript single-page app for the Ed-Tech Platform: a course
marketplace and learning experience where instructors publish video/document
courses and students enroll and track their progress.

This is the **frontend** only. It talks to the [Ed-Tech Platform backend](https://github.com/abdullahsadik00/Ed-Tech-Platform-backend)
(Express + Prisma + PostgreSQL) over a JSON API.

**[Live demo](https://ed-tech-platform-frontend-two.vercel.app)**: on the sign-in page, click **Demo student** or **Demo instructor**, or sign in manually:

| Role | Email | Password |
|---|---|---|
| Student | `demo.student@example.com` | `Demo@1234` |
| Instructor | `demo.instructor@example.com` | `Demo@1234` |

Demo data is reset on every backend deploy.

![Course catalog](docs/course-catalog.jpg)

## Tech stack

- **React 18** + **TypeScript** + **Vite**
- **React Router v6** for routing (`src/routes`)
- **TanStack Query** for all server state (`src/hooks/queries`)
- **Zustand** (with `persist`) for auth state (`src/hooks/use-auth.ts`)
- **Tailwind CSS v4** + **shadcn/ui** + Radix primitives
- **framer-motion** for animation

## Deployment

Hosted on Vercel and auto-deployed from `main`. `vercel.json` rewrites `/api/*` to the production API (https://ed-tech-platform-backend-ten.vercel.app), so the app calls the API same-origin and the httpOnly session cookies are first-party. It also sets the security headers, including the Content-Security-Policy.

## Features (v1)

- Public course catalog with search, level/price filters, and pagination
- Course detail pages with curriculum preview
- Email/password **signup** and **login** (JWT, stored in `localStorage`)
- Free-course **enrollment**
- Course **player** with a curriculum sidebar, video/document lessons, and
  **per-lesson progress tracking**
- Instructor flow: **create course → add sections & lessons → publish**
- Student & instructor dashboards (overview + my courses)

> Paid courses, quizzes, assignments, certificates, notifications, discussions,
> and the parent dashboard are out of scope for v1 (the backend schema reserves
> models for them, but they are not wired up).

## Getting started

### Prerequisites

- Node.js 18+
- The backend running locally (see `Ed-Tech-Platform-backend`) — it needs
  PostgreSQL 14+

### Install & run

```bash
npm install
npm run dev      # Vite dev server at http://localhost:5173
```

The app calls the API same-origin at `/api`; the Vite dev and preview servers proxy
that to `http://localhost:3000`. To proxy somewhere else:

```env
VITE_DEV_API_TARGET="http://localhost:3000"
```

The backend's `CLIENT_URL` must include the origin the app runs on
(e.g. `http://localhost:5173`), or state-changing requests are rejected by its CSRF check.

### Other scripts

```bash
npm run build    # type-check (tsc -b) + production build to dist/
npm run preview  # preview the production build
npm run lint     # ESLint
npm test         # Vitest unit tests (media URL safety, API client, session expiry)
```

See `docs/SETUP.md` for full backend + frontend setup, and `docs/ARCHITECTURE.md`,
`docs/FLOW.md`, `docs/PRD.md` for design details.
Current status, audit findings and roadmap: `PROJECT_STATUS.md`, `docs/audit/`, `docs/ENTERPRISE_ROADMAP.md`.

## Contributing

Bug reports, feature ideas, docs fixes and pull requests are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md); bugs and
feature requests use the issue forms in this repository.

The landing page (`/`) is built from real product data: screenshots of the running app and
live repository numbers from the public GitHub API. Repository links live in one place:
`src/config/site.ts`.

No licence has been chosen for the project yet.
