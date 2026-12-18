# CRS Web — Lab 13: Testing and Deployment

CSC337 Advanced Web Technologies · Lab 13. A small **Course Registration System** (Next.js 15 App Router + React 19 + TypeScript)
built to practise testing and deployment: Jest + React Testing Library, Playwright end-to-end, Lighthouse, GitHub Actions and Vercel.

The app is **self-contained**: it ships with an in-memory demo API (route handlers under `src/app/api`) so every test and
deployment works with no database. Set `API_URL` to point it at a real CRS API instead (see *Environment variables*).

---

## 1. Quick start

```bash
npm ci                 # install
npm run dev            # http://localhost:3000   (development only, never audit this)
npm test               # Jest + RTL (9 tests)
npm run lint
npm run build && npm start -- -p 3001      # production build on :3001
npx playwright install chromium            # once
npm run test:e2e       # Playwright (builds + starts the server itself)
npm run lighthouse     # with the production server running on :3001
```

Demo login: `ali@example.com` / `password123`. Requires Node 20+ (22 recommended).

---

## 2. What is implemented (mapped to the lab)

| Lab item | Where | Notes |
|---|---|---|
| 13.1 Jest + RTL setup | `jest.config.ts`, `jest.setup.ts`, `package.json` (`"test": "jest"`) | `next/jest`, jsdom, `@/` alias via `moduleNameMapper`, jest-dom matchers |
| 13.1 First test | `src/features/courses/CourseRow.test.tsx` | seats left + Register disabled when full |
| 13.2 Form + async tests | `RegistrationForm.test.tsx`, `useCourses.test.tsx`, `CoursesTable.test.tsx` | mocked `fetch`, fresh `QueryClient` per test, `retry: false` |
| 13.3 Playwright | `playwright.config.ts`, `e2e/register.spec.ts` | role/label locators, trace `on-first-retry`, state reset per test |
| 13.4 Lighthouse | `src/lib/api.ts` (`NEXT_PHASE` guard), `scripts/vitals.js` | audits the production build; exits non-zero if performance or accessibility < 90 |
| 13.5 GitHub Actions | `.github/workflows/ci.yml` | `verify` job (lint, test, build) + `e2e` job (Playwright, uploads report) |
| 13.6 Vercel | this README §6 + `.env.example` | env table, preview vs production, rollback |

### Graded tasks

| Task | Requirement | Delivered |
|---|---|---|
| 1 | Six tests: 2 component, 2 form validation, 1 hook success, 1 hook failure; green in CI | exactly those six + 3 bonus UI-path tests (success / 500 + Retry / empty) = **9 tests** |
| 2 | Playwright journey + wrong-password test | both in `e2e/register.spec.ts` |
| 3 | Deploy to Vercel; submit URLs, env table, rollback screenshot | steps and the filled-in table below; the URLs and screenshot are yours to add (needs your Vercel account) |

---

## 3. Project layout

```
crs-web/
├─ .github/workflows/ci.yml        CI: lint → test → build, then Playwright
├─ e2e/register.spec.ts            2 Playwright tests
├─ scripts/vitals.js               prints Lighthouse scores, fails if < 90
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, providers.tsx, globals.css, page.tsx (home, ISR 60 s)
│  │  ├─ login/page.tsx            sign-in form (Email / Password labels)
│  │  ├─ courses/page.tsx          renders <CoursesTable/>
│  │  ├─ dashboard/page.tsx        server component, redirects to /login if no session
│  │  └─ api/
│  │     ├─ auth/login, auth/logout
│  │     ├─ courses   (GET, paginated)       register (POST, needs session)
│  │     ├─ health    (GET → {status:"ok"})  revalidate (POST + secret header)
│  │     └─ reset     (POST, only when E2E=1)
│  ├─ features/courses/
│  │  ├─ CourseRow.tsx   RegistrationForm.tsx   CoursesTable.tsx   useCourses.ts
│  │  └─ *.test.tsx
│  ├─ lib/ api.ts (server loader + build guard) · auth.ts (HMAC cookie) · store.ts (demo data) · types.ts
│  └─ test/utils.tsx               makeWrapper(), jsonResponse(), sampleCourses
├─ jest.config.ts · jest.setup.ts · playwright.config.ts · .env.example
```

---

## 4. How the tests work

**Principle:** assert behaviour a user can see, not implementation. Queries use `getByRole` / `getByLabelText` / `findByText`
and never CSS classes or component internals, so the tests survive refactors but fail when behaviour breaks.

### Jest + React Testing Library (9 tests)

| File | Test | Category |
|---|---|---|
| `CourseRow.test.tsx` | shows "0 seats left" and disables Register when full | component |
| `CourseRow.test.tsx` | enables Register and calls `onRegister('CSC337')` when seats remain | component |
| `RegistrationForm.test.tsx` | bad number → "Format: FA23-BCS-045", `onSubmit` not called | form validation |
| `RegistrationForm.test.tsx` | valid number clears the error and calls `onSubmit` (normalised to upper case) | form validation |
| `useCourses.test.tsx` | success: returns the list from `/api/courses?page=1` | data hook |
| `useCourses.test.tsx` | failure: HTTP 500 → `isError` | data hook |
| `CoursesTable.test.tsx` | loading → row appears | bonus |
| `CoursesTable.test.tsx` | 500 → error + Retry button → recovers | bonus |
| `CoursesTable.test.tsx` | empty list → "No courses available." | bonus |

Key details:

- **Network is mocked** with `jest.spyOn(global, 'fetch')`; `afterEach(jest.restoreAllMocks)`. jsdom has no `fetch`/`Response`, so
  `jest.setup.ts` installs a placeholder `fetch` that rejects (an un-mocked test fails loudly) and `jsonResponse()` builds a
  Response-like object.
- **`retry: false`** on a fresh `QueryClient` per test (`makeWrapper`). Otherwise React Query retries a failed request 3× with back-off and the
  error test times out. A fresh client per test also stops cached data leaking between tests.
- `<tr>` is rendered inside `<table><tbody>` to keep the DOM valid.

### Playwright (2 tests)

1. **student signs in and registers for a course** — login → `/dashboard` → `/courses` → click Register in the CSC336 row → `role=status` says "Registered".
2. **wrong password** — shows the "Invalid email or password" alert and the URL stays on `/login`.

`beforeEach` calls `POST /api/reset` so a second run does not fail with `ALREADY_REGISTERED`. That endpoint returns 404 unless the server
was started with `E2E=1`, which `playwright.config.ts` sets for the server it launches. Tests run against a **production build** on port 3001.

**Reading a trace:** on a failure run `npx playwright show-report`, open the failed test, then the **Trace** tab. You can scrub the timeline,
see the DOM snapshot before/after each action, the network calls and console. Traces are recorded `on-first-retry` (CI retries once).

---

## 5. Lighthouse (13.4)

Never audit `next dev` (unminified, gives false results). Audit the production build:

```bash
npm run build && npm start -- -p 3001
npm run lighthouse        # writes lh.json, prints scores, fails if performance or accessibility < 90
```

**Build tolerance:** pages that fetch from `API_URL` at build time would fail in CI, where no API exists. `getCourses()` therefore returns `[]` when
`NEXT_PHASE === 'phase-production-build'` and `API_URL` is unset. The home page is incremental-static (`revalidate = 60`), so it shows the real
number after the first revalidation.

Accessibility choices that help the score: `lang="en"`, page `<title>` + meta description, `<main>`/`<nav>` landmarks, labelled inputs, table
`<caption>` and `scope="col"`, WCAG-AA colour contrast, `role="alert"`/`role="status"` live regions.

---

## 6. CI and deployment

### GitHub Actions (`.github/workflows/ci.yml`)

- `verify`: checkout → Node 22 with npm cache → `npm ci` → `npm run lint` → `npm test -- --ci` → `npm run build` (with throwaway `AUTH_SECRET: ci-only-secret`).
- `e2e` (runs after `verify`): installs Chromium, runs Playwright, uploads `playwright-report/` and `test-results/` as artifacts.
- Real secrets go in **Repository Settings → Secrets and variables → Actions**, never in the YAML.
- To demo red→green: push a deliberately failing test, watch the run fail, fix it, watch it pass.

### Vercel (Task 3 — do this with your account)

If you use an external CRS API: host MongoDB on Atlas and the API on Render/Railway/Fly (or a `cloudflared` tunnel for a demo) and set `API_URL`.
The bundled demo data needs none of that (note: in-memory data resets on every serverless cold start, which is fine for a demo).

1. Push `crs-web` to GitHub. In Vercel: **Add New → Project**, import the repo (framework auto-detected as Next.js).
2. **Settings → Environment Variables**, add the variables below and choose the scope for each.
3. **Deploy.** Open a branch + pull request: Vercel builds a **Preview** URL for it.
4. Merge to `main`: Vercel creates the **Production** deployment.
5. Break something on a branch (e.g. throw in `/api/health`), deploy it, then **Deployments → (previous good build) → Instant Rollback** on production.
6. Check `https://<your-app>/api/health` → `{"status":"ok",...}`.
7. Verify no secret ships to the browser: DevTools → Sources → search for the secret values. Nothing should match
   (this repo's build was checked by grepping `.next/static` for `AUTH_SECRET`, `REVALIDATE_SECRET`, `API_KEY` and the secret values: no matches).

### Environment variable table

| Variable | Server-only or public | Scope | Value source |
|---|---|---|---|
| `API_URL` | Server-only | Production + Preview | Public address of the hosted CRS API (leave empty to use the built-in demo data) |
| `API_KEY` | Server-only | Production + Preview | Issued by the API host; sent as `x-api-key` |
| `AUTH_SECRET` | Server-only | Production + Preview (different value per scope is better) | New value: `openssl rand -base64 32` — **not** your local one |
| `REVALIDATE_SECRET` | Server-only | Production + Preview | New random string; callers send it as `x-revalidate-secret` |
| `NEXT_PUBLIC_APP_NAME` | **Public** (inlined into the JS bundle on purpose) | Production + Preview | Plain text, e.g. `CRS Web` |

Rule: anything prefixed `NEXT_PUBLIC_` is shipped to every visitor; everything else stays on the server. `NODE_ENV`, `NEXT_PHASE` and `VERCEL_*` are set by the platform.

---

## 7. Viva answers

- **Why role-based queries?** They mirror how users and assistive tech find elements, so tests check accessible behaviour and survive refactors (class names or markup can change). They also push you to build accessible UI.
- **Why `retry: false` in tests?** React Query retries failed requests 3 times with exponential back-off by default; the error-path test would wait for all retries and time out. Disabling it makes failure deterministic and fast.
- **Preview vs production deployment?** A preview is built for every branch/PR push at its own URL for review and uses the *Preview* env scope; production is built from `main`, serves the production domain and uses the *Production* scope. Both are immutable, which is why Instant Rollback is possible.
- **Where do secrets live?** In Vercel project Environment Variables (server-only, no `NEXT_PUBLIC_`) and GitHub Actions Secrets for CI; never in the repo, the YAML or client code.
- **Test pyramid?** Many fast unit/component tests, a few integration tests, very few slow end-to-end tests that prove the whole system.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Cannot find module '@/…'` in Jest | alias not mapped | `moduleNameMapper` in `jest.config.ts` (already added) |
| `fetch`/`Response` is not defined | jsdom has no fetch | placeholder in `jest.setup.ts` + `jsonResponse()` helper |
| Passes locally, fails in CI | relies on API or local data | mock the network; keep e2e in its own job |
| Build fails in CI with `fetch failed` | page calls the API at build time | the `NEXT_PHASE` guard in `src/lib/api.ts` |
| Vercel build passes, runtime 500 | env var missing in that scope | set it for Production **and** Preview |
| Playwright times out on start | slow build | raise `timeout` in `webServer`, or run against a running server |
| Second Playwright run fails `ALREADY_REGISTERED` | state not reset | `beforeEach` reset (already added) |
| TS error on `import './globals.css'` | TypeScript 6 checks side-effect imports | `noUncheckedSideEffectImports: false` + `src/globals.d.ts` (already added) |

---

## 9. Verification status

Verified in the build environment: `npm test` (9/9 pass), `npm run lint` (clean), `npx tsc --noEmit`, `npm run build` (succeeds with no API running),
and a curl walkthrough of the production server (health, login ok/bad, protected dashboard redirect, register, duplicate and full-course errors,
revalidate secret) plus a secret-leak grep of the shipped JS.

**Not run here:** the Playwright browser tests, Lighthouse and the actual GitHub/Vercel steps, because they need a browser download and your accounts.
Run `npx playwright install chromium && npm run test:e2e` locally and report any failure.
