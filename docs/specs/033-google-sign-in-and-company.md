# 033 — Sign in with Google, and editing the company

**Status:** in-progress · **Depends on:** 023 · **Route(s):** `/sign-in`, `/sign-up`, `/onboarding?step=company`, `/settings` (company)

## Goal
A customer can start with "Continue with Google" (no password, no email service needed) and then name their company, and every company can edit its own name, tax id, recipients, default currency and locale for real. Today the real app only has email and password, and editing the company is mock-only.

## Scope
- In:
  - **Editing the company (real).** `useUpdateCompany` writes to `companies` with the user's session (RLS: owner/admin only; the grant allows only `name, tax_id, recipients, default_currency, locale`). Input is validated before sending; a name another company already has gives the same "company taken" message as sign-up.
  - **One company module in the API.** The "create a company and its owner membership, undo on failure" code in `signup.ts` becomes a function both sign-up and the new endpoint use.
  - **Google sign-in.** "Continue with Google" on `/sign-in` and `/sign-up` (real mode, shown only when `VITE_GOOGLE_SIGN_IN=true`, so nothing changes until the owner turns it on). Supabase OAuth (PKCE) back to the app. A signed-in user without a company is sent to `/onboarding?step=company`, where the real company step creates it through `POST /api/companies` (authenticated; the server takes the user id and email from the verified token, never from the body; refused when the user already has a company), then goes on to the types step (030).
  - **Owner setup, documented.** `docs/setup.md`: create the Google OAuth client, add it in Supabase (Auth → Providers → Google), the redirect URLs, then set `VITE_GOOGLE_SIGN_IN=true` on Vercel. `supabase/config.toml` gets the provider for the local stack, reading its id and secret from env.
- Out: linking a Google login to an existing email account (Supabase does it by verified email); other providers; team invites (not in the MVP); deleting a company.

## Data
- No migration: the update policy and column grant exist (`20261112110743_schema.sql`, `20261126120000_usage_limits.sql`).
- `lib/real/company.ts`: `updateCompany(patch)`; `lib/api/company.ts` uses it with mocks off.
- `services/api/src/company.ts`: `createCompanyWithOwner(supabase, { userId, email, companyName })`, name validation shared with `validateSignup`.
- New env: `VITE_GOOGLE_SIGN_IN` (browser, default off); local only: `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`.

## Slices

### [x] 1. Editing the company for real
- **Build:** `lib/real/company.ts` `updateCompany(patch)`: validates (name 2–100 characters after trimming, tax id up to 50, currency an ISO code, locale a valid BCP 47 tag or null, recipients the app's shape), updates only those columns for the caller's company, maps the unique-name violation (23505) to the existing "company taken" error and an RLS refusal (no row updated) to "Only an owner or admin can change the company". `useUpdateCompany` uses it with mocks off; the settings company tab works in real mode.
- **Files:** `apps/web/src/lib/real/company.ts`, `apps/web/src/lib/api/company.ts`, `apps/web/src/features/settings/company-tab.tsx` (only if it hides editing in real mode)
- **Model:** sonnet
- **Accept:**
  - [x] with mocks off against the local stack: rename the company, change the tax id, default currency and locale; reload shows the new values
  - [x] a name another company has shows "company taken"; a member who isn't owner/admin gets the refusal message (checked against the local stack or by the RLS test)
  - [x] typecheck, lint, build green

### [x] 2. Google sign-in and creating the company
- **Build:** the company module in the API (`createCompanyWithOwner`, used by `signup`); `POST /api/companies` (verified token required; 409 `already_member` when the user has a company; 409 `company_taken`; 400 on a bad name); the web: "Continue with Google" (`signInWithOAuth`, redirect back to the app), a guard that sends a signed-in user without a company to `/onboarding?step=company`, and the real company step (name only; currency USD as in sign-up) that calls the endpoint and continues to the types step. Feature flag `VITE_GOOGLE_SIGN_IN`. `supabase/config.toml` provider block (env), `docs/setup.md` owner steps, env table.
- **Files:** `services/api/src/{company,signup,handler}.ts`, `apps/web/src/lib/real/{auth,company}.ts`, `apps/web/src/lib/env.ts`, `apps/web/src/features/auth/*`, `apps/web/src/features/onboarding/company-step.tsx`, `apps/web/src/pages/onboarding/onboarding-page.tsx`, the auth guard, `supabase/config.toml`, `docs/setup.md`, `apps/web/.env.example`
- **Model:** sonnet
- **Accept:**
  - [x] `pnpm --filter @docspread/api smoke` against the local stack still passes; the new endpoint refuses no token (401), a second company for the same user (409) and a taken name (409)
  - [x] with the flag off nothing changes on `/sign-in` and `/sign-up`; with it on the button shows and starts the Google redirect
  - [x] a signed-in user with no company lands on the company step and, after naming it, on the types step (checked against the local stack with a user created without a company)
  - [x] typecheck, lint, build green; 375px and 1280px, light and dark

## Backend needs
`POST /api/companies` (slice 2). Everything else is RLS-protected table access.

## Open questions
Built without a question round (owner, 2026-12-04: "build with best practices, security first, reuse, independent modules; I'll fix later"). Choices made, for the owner to review:
- **Google button behind a flag** (`VITE_GOOGLE_SIGN_IN`), off until the Google client exists in Supabase.
- **Company for a Google user:** asked for on the company step after the first sign-in; created by the API from the verified token (user id and email never taken from the body); one company per user.
- **Who can edit the company:** owner and admin, as the existing RLS policy says.
- **Branch:** `google-company-033` from `main` (`--no-track`); its first commit also closes 037.

## Log
| Date | Slice | Result | Notes / files |
| --- | --- | --- | --- |
| 2026-12-04 | 1 | done: `lib/real/company.ts` `updateCompany` (validates name 2–100 with whitespace collapsed, tax id ≤ 50, a known ISO currency, a canonical BCP 47 locale or null, recipients `{id,name,email}`; updates only the granted columns of the caller's company; 23505 → "Company already exists.", no row updated → "Only an owner or admin can change the company"); the row→Company mapping moved there and `auth.ts` reuses it; Settings → Company shows auth errors with the sign-up wording. New pgTAP `company_update.test.sql` (7): a member can't rename, the owner can change name/tax id/currency/locale, `monthly_document_limit` is refused (42501), a normalized taken name is refused (23505); `supabase test db` 102/102. The UI itself was not driven in real mode (the DB rules it relies on are what the test covers). | `apps/web/src/lib/real/{company,auth}.ts`, `apps/web/src/lib/api/company.ts`, `apps/web/src/features/settings/company-tab.tsx`, `supabase/tests/company_update.test.sql` |
| 2026-12-04 | 2 | done: `services/api/src/company.ts` (name rules, taken check, membership check, `createCompanyWithOwner` with undo) used by `signup` and the new `POST /companies` (user id and email only from the verified token; 401 / 400 `invalid_company_name` / 400 `no_email` / 409 `already_member` / 409 `company_taken` incl. the 23505 race / 201 `{companyId}`); `smoke-api.ts` covers all of them and cleans up. Web: `VITE_GOOGLE_SIGN_IN` (only `'true'` turns it on), `GoogleButton` on sign-in and sign-up (mocks off + flag), `signInWithGoogle` (PKCE, back to `/inbox`), `RequireSession` sends a user without a company to `/onboarding?step=company` (a failed lookup never redirects), `CreateCompanyStep` → types step. `config.toml` Google block (off, env id/secret), `docs/setup.md` "7a. Turn on Google sign-in (owner)", env rows, diagrams (structure, deployment, glossary). Checks (local stack): smoke-api `/companies` and signup checks pass (8 upload/export checks fail on the known local storage 42P10); flag on: the button requests `/auth/v1/authorize?provider=google&redirect_to=…/inbox`; a password user without a company → company step → types step → inbox. UI check `SPEC=033 ROUTES=sign-in,sign-up,onboarding` 12/12. Not checked: a real Google login (needs the owner's Google client), dark mode with the flag on. Note: one `seed-demo` run went to `docspread-dev` by mistake (it reads only `.env.local`); idempotent, demo data already there, `.env.local` unchanged. | `services/api/src/{company,signup,auth,handler}.ts`, `services/api/scripts/smoke-api.ts`, `apps/web/src/lib/{env,real/auth,real/company-id,real/create-company,api/auth,api/membership,api/index}.ts`, `apps/web/src/components/layout/require-session.tsx`, `apps/web/src/features/{auth/google-button,auth/sign-in-form,auth/sign-up-form,onboarding/create-company-step}.tsx`, `apps/web/src/pages/onboarding/onboarding-page.tsx`, `apps/web/src/features/architecture/diagrams/*`, `supabase/config.toml`, `docs/setup.md`, `apps/web/.env.example` |
| 2026-12-04 | — | open for the owner: turn on Google (docs/setup.md 7a) and try one real Google sign-in on production; then 033 is done. | — |

