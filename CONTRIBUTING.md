# Contributing to EdTech

Thanks for helping. EdTech is an open-source course platform for learners, teachers and the
schools and companies that train people. It lives in two repositories:

| Repository | What's in it |
|---|---|
| [Ed-Tech-Platform-frontend](https://github.com/abdullahsadik00/Ed-Tech-Platform-frontend) (this repo) | React + TypeScript SPA: landing page, catalog, player, course builder, dashboards |
| [Ed-Tech-Platform-backend](https://github.com/abdullahsadik00/Ed-Tech-Platform-backend) | Express + Prisma + PostgreSQL API |

Please read and follow the [Code of Conduct](CODE_OF_CONDUCT.md). The engineering standards the
project works to are in [CLAUDE.md](CLAUDE.md), and the current state and priorities are in
[PROJECT_STATUS.md](PROJECT_STATUS.md) and [docs/ENTERPRISE_ROADMAP.md](docs/ENTERPRISE_ROADMAP.md).

## Ways to help

- **Report a bug.** Use the *Bug report* issue form, with steps to reproduce, what you expected and what happened.
- **Suggest a feature.** Use the *Feature request* form. Say who it helps (learners, teachers, organisations) and why.
- **Fix something.** Issues labelled `good first issue` are a good start. Comment on the issue before you begin, so work isn't duplicated.
- **Improve the docs.** Setup notes, architecture and the API reference are all Markdown in `docs/` (both repos).

Please **don't** report security problems in public issues. Report them privately as described in
[SECURITY.md](SECURITY.md).

## Running it locally

You need **Node.js 20+**, **PostgreSQL 14+** and Git. Full details: [docs/SETUP.md](docs/SETUP.md).

```bash
# Backend (port 3000)
git clone https://github.com/abdullahsadik00/Ed-Tech-Platform-backend.git
cd Ed-Tech-Platform-backend
npm install
cp .env.example .env          # set DATABASE_URL and a JWT_SECRET of at least 32 characters
npx prisma migrate dev        # create the schema
npm run db:seed               # optional: demo learner, demo teacher and three courses
npm run dev
```

```bash
# Frontend (port 5173; /api is proxied to the backend)
git clone https://github.com/abdullahsadik00/Ed-Tech-Platform-frontend.git
cd Ed-Tech-Platform-frontend
npm install
npm run dev
```

In development, verification and password-reset emails are printed to the backend console.

## Making a change

1. Fork the repository and create a branch from `main`: `feat/short-description`, `fix/…` or `docs/…`.
2. Keep the change focused: one fix or feature per pull request.
3. Add or update tests for behaviour you change.
4. Make sure the checks pass locally (below), then open a pull request against `main` and fill in the template.

### Checks

**Frontend** (these run in CI on every push and pull request):

```bash
npm run lint      # ESLint, must have 0 errors
npm test          # Vitest unit tests
npm run build     # type-check + production build
```

**Backend:**

```bash
npx tsc --noEmit
createdb edtech_test
DATABASE_URL="postgresql://localhost:5432/edtech_test" npm test   # integration tests against a real PostgreSQL
```

The backend tests reset the database they run against, so always point them at a disposable one.

**End-to-end (frontend repo, Playwright):** with both repositories checked out side by side and
a disposable database:

```bash
DATABASE_URL="postgresql://localhost:5432/edtech_e2e" npm run e2e
```

CI runs these on every pull request in both repositories (see README, "End-to-end tests").

### Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat: …`, `fix: …`, `docs: …`,
`test: …`, `refactor: …`, `chore: …`. The frontend has a commitlint config for this. Explain *why*
in the body when it isn't obvious.

### What reviewers look for

- **Security:** behaviour is checked on the server, not just hidden in the UI. Validate all input. Never commit secrets.
- **Organisations:** data stays inside its organisation. Never trust an organisation id sent by the client.
- **UI:** loading, empty and error states; keyboard and screen-reader access; works on phones.
- **Database:** migrations are additive where possible; breaking changes are called out in the PR.

## Licence

The project hasn't chosen a licence yet. Until it does, check with the maintainer before reusing
code outside this project.
