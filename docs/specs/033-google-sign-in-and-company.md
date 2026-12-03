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

### [ ] 1. Editing the company for real
- **Build:** `lib/real/company.ts` `updateCompany(patch)`: validates (name 2–100 characters after trimming, tax id up to 50, currency an ISO code, locale a valid BCP 47 tag or null, recipients the app's shape), updates only those columns for the caller's company, maps the unique-name violation (23505) to the existing "company taken" error and an RLS refusal (no row updated) to "Only an owner or admin can change the company". `useUpdateCompany` uses it with mocks off; the settings company tab works in real mode.
- **Files:** `apps/web/src/lib/real/company.ts`, `apps/web/src/lib/api/company.ts`, `apps/web/src/features/settings/company-tab.tsx` (only if it hides editing in real mode)
- **Model:** sonnet
- **Accept:**
  - [ ] with mocks off against the local stack: rename the company, change the tax id, default currency and locale; reload shows the new values
  - [ ] a name another company has shows "company taken"; a member who isn't owner/admin gets the refusal message (checked against the local stack or by the RLS test)
  - [ ] typecheck, lint, build green

### [ ] 2. Google sign-in and creating the company
- **Build:** the company module in the API (`createCompanyWithOwner`, used by `signup`); `POST /api/companies` (verified token required; 409 `already_member` when the user has a company; 409 `company_taken`; 400 on a bad name); the web: "Continue with Google" (`signInWithOAuth`, redirect back to the app), a guard that sends a signed-in user without a company to `/onboarding?step=company`, and the real company step (name only; currency USD as in sign-up) that calls the endpoint and continues to the types step. Feature flag `VITE_GOOGLE_SIGN_IN`. `supabase/config.toml` provider block (env), `docs/setup.md` owner steps, env table.
- **Files:** `services/api/src/{company,signup,handler}.ts`, `apps/web/src/lib/real/{auth,company}.ts`, `apps/web/src/lib/env.ts`, `apps/web/src/features/auth/*`, `apps/web/src/features/onboarding/company-step.tsx`, `apps/web/src/pages/onboarding/onboarding-page.tsx`, the auth guard, `supabase/config.toml`, `docs/setup.md`, `apps/web/.env.example`
- **Model:** sonnet
- **Accept:**
  - [ ] `pnpm --filter @docspread/api smoke` against the local stack still passes; the new endpoint refuses no token (401), a second company for the same user (409) and a taken name (409)
  - [ ] with the flag off nothing changes on `/sign-in` and `/sign-up`; with it on the button shows and starts the Google redirect
  - [ ] a signed-in user with no company lands on the company step and, after naming it, on the types step (checked against the local stack with a user created without a company)
  - [ ] typecheck, lint, build green; 375px and 1280px, light and dark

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
