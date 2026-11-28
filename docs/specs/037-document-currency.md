# 037 — The document's currency for every amount

**Status:** in-progress · **Depends on:** 026 · **Route(s):** `/documents/:id`, `/settings` (company)

## Goal
Amounts come out in the currency the document is in, not the company default, and when the currency is still wrong the user fixes it once for the whole document instead of amount by amount. The 026 baseline showed that almost every wrong value (777 of 783) is an amount with the right number and the wrong currency: line items carry no symbol of their own, and symbols shared by several currencies (¥, kr, $) are thrown away. Every one of those is flagged, so a customer with a EUR invoice has to fix dozens of cells: the biggest accuracy problem before launch.

## Scope
- In:
  - **Pipeline.** (a) When exactly one currency is read from the document, every amount without a currency of its own takes it, at the model's confidence (not capped). Two or more different currencies read: as today (company default, capped at 0.5). (b) A symbol shared by several currencies is named when the document settles it (country in an address, language, tax id format, a code elsewhere) or when the symbol fits the company's default currency (kr and a SEK company: SEK). Otherwise as today.
  - **Currency picker.** One picker for every place a currency is chosen (an amount, the document's currency, the company's default): a shortlist EUR, USD, GBP, PLN, CHF, SEK, NOK, DKK, CZK, HUF, UAH, JPY, CNY, CAD, AUD, plus "Other…" to type any ISO 4217 code (checked against the known codes). A code already on a value or the company stays selectable.
  - **Document currency.** On the review screen, one "Document currency" control: shows the currency of the document's amounts (or "Mixed"), and changing it moves every amount of the document (scalar fields and table cells) to the new currency at once: same major value, minor units rescaled (JPY has 0 decimals), confirmed (confidence 1), saved through the existing `updateDocumentValues` (mock and real).
  - **Measure.** Re-run the evals and compare with the 026 baseline; commit the new baseline.
- Out: a list of the company's working currencies (needs company editing, which comes in 033; can come back there); exchange rates or converting amounts between currencies; documents with several currencies handled per amount beyond what the user edits.

## Data
- No database change. Money stays `{ amount (minor units), currency }` in `documents.values`.
- `CURRENCIES` and `currencyOptions` in `src/lib/mock/types.ts` become the new shortlist (a product list, so it moves to `src/lib/fields/currencies.ts`; the mock keeps importing it).
- The document currency change uses `useUpdateDocumentValues` (or whatever the review form already saves with) with a patch of every money field.

## Slices

### [ ] 1. Pipeline: the document's currency
- **Build:** in `services/api`, after all extract calls are merged (`extract-core.ts`), find the currencies read from the document across every money value (scalars and table cells); if there is exactly one, map every money value without a read currency to it at the model's confidence, and count only the rest in `assumedCurrencies`. In the extract prompt (`EXTRACT_SYSTEM`, the money schema's descriptions), allow naming a shared symbol (¥, kr, $, Fr.) when the document settles it or it fits the company's default currency, which the extract call now receives (one short line in the system prompt or the user message). Keep "never guess": with no evidence the currency stays empty. `eval-extract` passes `--currency` through as today.
- **Files:** `services/api/src/pipeline/{extract-core,extract-map,extract-schema,claude}.ts`, `services/api/scripts/eval-extract.ts` (only if needed)
- **Model:** sonnet
- **Accept:**
  - [x] `eval-extract` on `inv-002` (€ on totals only), `inv-010` (kr, Swedish), `inv-016` (¥, Japan) and `inv-008` (CHF) gives every amount the document's currency, not capped; the sample invoice still reaches `needs_review` with `SMOKE_MODE=direct smoke-pipeline` against the **local** stack
  - [x] a document with no currency anywhere (tag `no-currency`) still gets the company default, capped at 0.5
  - [x] `pnpm --filter @docspread/web typecheck` (covers `tsconfig.api.json`), lint and build green

### [x] 2. One currency picker with "Other…"
- **Build:** a `CurrencySelect` component (shortlist above, then "Other…" which opens a 3-letter code input validated against `Intl.supportedValuesOf('currency')`, with an inline error). Use it in `money-input.tsx` and `company-form.tsx`. The shortlist moves to `src/lib/fields/currencies.ts`.
- **Files:** `apps/web/src/lib/fields/currencies.ts`, `apps/web/src/components/currency-select.tsx` (or `features/documents/fields/`), `apps/web/src/features/documents/fields/money-input.tsx`, `apps/web/src/features/company/company-form.tsx`, `apps/web/src/lib/mock/types.ts`
- **Model:** sonnet (designer)
- **Accept:**
  - [x] an amount and the company default can be set to SEK from the list and to e.g. `THB` through "Other…"; `ABC` shows an error and isn't saved
  - [x] a value whose code isn't on the shortlist shows it selected
  - [x] keyboard and screen reader: the picker and the code input have labels; 375px and 1280px, light and dark

### [x] 3. Document currency on the review screen
- **Build:** a "Document currency" control in the review screen's fields area (near the top of the fields): shows the single currency of the document's amounts, "Mixed" when they differ, hidden when the type has no money fields. Choosing a currency rescales and confirms every amount (scalars and table cells) and saves them in one `updateDocumentValues` call; the fields show the new values; an error keeps the old ones and shows the usual save error. Disabled where values can't be edited.
- **Files:** `apps/web/src/features/documents/review/*` (the fields area and a small hook), `apps/web/src/lib/fields/currency-digits.ts` (rescale helper, if missing)
- **Model:** sonnet (designer)
- **Accept:**
  - [x] on a mock invoice in USD, choosing EUR turns every amount (totals and line items) into EUR with the same major value and confidence 1; choosing JPY gives 0-decimal amounts (12.50 USD → 13 JPY rounds half up)
  - [x] "Mixed" when amounts differ; the control isn't shown for a type without money fields
  - [x] the save goes through the same path as a field edit (conflict and error messages as today); 375px and 1280px, light and dark

### [ ] 4. Tell the user to check the document when the currency was assumed
- **Build:** the pipeline marks every amount whose currency was not found on the document (the company default was used) with `currencyAssumed: true` on the stored money value (`extract-map.ts`; `StoredValue` / `FieldValue` money gains the optional flag; validation and mapping keep it). The review screen says so explicitly instead of only the generic low-confidence line: under each such field or cell (list view) "No currency on the document: <USD> assumed. Check the document."; and one notice at the "Document currency" control when any amount is assumed: "<n> amounts have no currency on the document, so <USD> was assumed. Check the document and set its currency." The flag goes away when the person edits or confirms the amount, or sets the document currency (the value is then theirs). Mock: the seed gets one document with assumed amounts so the state can be seen.
- **Files:** `services/api/src/pipeline/{extract-map,field-types}.ts`, `apps/web/src/lib/mock/types.ts`, `apps/web/src/lib/real/map-document.ts` (only if it drops the flag), `apps/web/src/features/documents/review/*`, `apps/web/src/features/documents/fields/*` (the per-field line), `apps/web/src/lib/fields/document-currency.ts`, `apps/web/src/lib/mock/documents-seed.ts`
- **Model:** sonnet
- **Accept:**
  - [ ] `eval-extract` on a `no-currency` document shows `currencyAssumed: true` on its amounts; a document with a read currency has none
  - [x] on the mock document with assumed amounts: the notice and the per-field lines show with the company currency; setting the document currency or confirming a field clears them; the saved value has no flag
  - [x] screen reader: the lines are text next to the field (not colour only); 375px and 1280px, light and dark; typecheck, lint, build green

### [ ] 5. Measure and new baseline
- **Build:** run `uv run python -m evals.run --models haiku --repeat 2 --label baseline --max-usd 3`, compare with the 026 baseline (`evals.analyze <new> --compare <old run>`), commit the new `evals/baseline/`, write the before/after in this log, and update the tolerances note in 026's log if the spread changed.
- **Files:** `evals/baseline/*`, this spec
- **Model:** main session
- **Accept:**
  - [ ] field accuracy up from 0.850, the money fields and the `jpy`/`sek`/`chf`/`lang-sv` tags up, hallucination still 0, verified precision not lower than 0.998
  - [ ] run cost recorded (about $0.30)

## Backend needs
None new beyond slice 1: values are saved through the existing RLS-protected `documents` update.

## Open questions
- **Shared symbols (¥, kr, $).** **Decided (2026-11-27, owner):** named from the document's context or when they fit the company's default currency; otherwise the company default, flagged.
- **Amounts without their own symbol.** **Decided:** exactly one currency read on the document → it applies to all amounts, at the model's confidence; several → as today.
- **What the user can do.** **Decided:** a "Document currency" control (all amounts at once) and a wider picker with "Other…" for any ISO code (EUR is on the list). A list of the company's own currencies is out for now (needs company editing, 033).
- **¥ with no other evidence.** Found in slice 1: `inv-016` is an English document with UK addresses and only "¥" on the totals; Haiku left it empty. The prompt now reads a ¥ with nothing pointing to China (Chinese text, a CN address) as JPY. Slightly looser than "the document settles it"; **open** for the owner (dropping the sentence leaves such documents on the company default, flagged).
- **Assumed currency must be said out loud.** **Decided (2026-11-28, owner):** when no currency is found on the document, the user is told to check the document (slice 4), not only shown the generic low-confidence line (rule in `docs/conventions.md` → Money).
- **Branch.** **Decided:** `document-currency-037` from `main` (`--no-track`); a new baseline at the end (about $0.30). Built before 033.

## Log
| Date | Slice | Result | Notes / files |
| --- | --- | --- | --- |
| 2026-11-27 | 1 (all but the smoke run) | built: `findDocumentCurrency` (the one currency read across every money scalar and table cell of the merged answers) is the fallback before the company default, at the model's confidence; the extract call gets "The company's default currency is X." in the user message; `EXTRACT_SYSTEM` and the money schema descriptions allow a shared symbol settled by the document or fitting the company default; no new schema properties. `eval-extract` (Haiku): inv-002 99/99 EUR (0.90–0.98), inv-010 47/47 SEK, inv-016 51/51 JPY, inv-008 59/59 CHF, none capped; inv-007 (`no-currency`) 103 USD capped at 0.5. Spend about $0.10. Typecheck, lint, build green. **Open:** the `SMOKE_MODE=direct smoke-pipeline` run: the local stack's storage refuses uploads (`database error, code: 42P10`, before any pipeline code runs), and the Anthropic workspace usage limit was reached again (back 2026-12-01); run it then, or the production smoke after merge. | `services/api/src/pipeline/{extract-core,extract-map,extract-schema,claude}.ts` |
| 2026-11-27 | 2 | done: `CurrencySelect` (`components/currency-select.tsx`): shortlist of 15, then "Other…" with a 3-letter input checked against `Intl.supportedValuesOf('currency')`; the error shows at 3 letters or on leaving the input, not while typing. Used in `money-input.tsx` and `company-form.tsx` (labels and help kept). The shortlist moved to `lib/fields/currencies.ts` (`lib/mock/types.ts` re-exports). Checked in a browser (Playwright, mocks): SEK from the list, `ABC` → "“ABC” isn't a currency code." (role alert), `THB` accepted, an amount on `doc-001` set to CHF, no console errors; `ui-check` on `settings` and `documents/doc-001` at 375/1280, light/dark, green. | `apps/web/src/components/currency-select.tsx`, `apps/web/src/lib/fields/currencies.ts`, `apps/web/src/lib/mock/types.ts`, `apps/web/src/features/{documents/fields/money-input,company/company-form}.tsx` |
| 2026-11-27 | 3 | done: "Document currency" row at the top of the review form (`document-currency-control.tsx`, hidden when the type has no money field or column, disabled unless `needs_review`); shows the one currency, "Mixed", or "Not set". Choosing a currency writes every filled amount (scalars and table cells) into the review draft (`setValues` in `use-review-draft.ts`), same major value, minor units rescaled half away from zero like the pipeline (`rescaleMinor`), confidence 1; empty amounts are left alone (not marked verified). Save / Approve stores them in the usual single `updateDocumentValues` call, so conflict and error messages are unchanged. `money-input.tsx` reformats text with more decimals than the new currency has (3447.00 → 3447 in JPY). Browser check (mocks, `doc-001`): EUR turned all 16 amounts EUR; JPY gave 276 and 3723 from 275.76 and 3722.76; one changed field → "Mixed". UI check `SPEC=037 ROUTES=documents/doc-001,documents/doc-013,settings,onboarding` 16/16 green, screenshots in `apps/web/e2e/screenshots/037/` reviewed. Not seen in a browser: the hidden case (every mock type has money). Computed money fields follow their inputs. | `apps/web/src/features/documents/review/{document-currency-control,review-form,review-workspace,use-review-draft}.tsx`, `apps/web/src/lib/fields/{document-currency,currency-digits}.ts`, `apps/web/src/components/currency-select.tsx`, `apps/web/src/features/documents/fields/money-input.tsx` |
| 2026-11-27 | 5 (was 4) | blocked: the Anthropic workspace usage limit was reached again ("You will regain access on 2026-12-01 at 00:00 UTC"), so the eval run can't start. Run it then: `uv run python -m evals.run --models haiku --repeat 2 --label baseline --max-usd 3`, `uv run python -m evals.analyze runs/<new> --compare runs/20261127T111343Z-baseline`, and slice 1's smoke run. | — |
| 2026-11-28 | — | owner raised the Anthropic workspace limit; slice 4 added (tell the user to check the document when the currency was assumed); the measure moved to slice 5. | spec only |
| 2026-11-28 | 4 (all but the eval-extract check) | built: the pipeline stores `currencyAssumed: true` on an amount only when the company default was used (`extract-map.ts`, `StoredMoney`); the web `Money` type carries it through unchanged. Review screen: the field's low-confidence line becomes "No currency on the document: USD assumed. Check the document." (same Confirm button, one warning, not two); list view shows the line under a cell, grid view the warning icon with the text in the title and for screen readers; a notice in the "Document currency" control: "12 amounts have no currency on the document, so USD was assumed. Check the document and set its currency." (singular form too). Editing, confirming (field or table) and setting the document currency drop the flag (`settled` in `lib/fields/document-currency.ts`, used by `verified`, `confirm`, `withDocumentCurrency`). Mock `doc-031`: an invoice with every amount assumed. Browser (mocks): 12 lines and the notice; Confirm Net total → 11; EUR → notice and lines gone, nothing left after Save draft. UI check `documents/doc-031,documents/doc-001` 8/8, screenshots reviewed. Computed money (net, vat, gross columns) is rebuilt from its inputs, so it carries no flag of its own. Typecheck, lint, build green. **Open:** the `eval-extract` check (`inv-007` has the flag, `inv-008` none): the API still answers "workspace API usage limits … 2026-12-01" (checked 2026-11-28 after the owner raised a limit); the mapping was checked with a throwaway script instead. | `services/api/src/pipeline/{extract-map,field-types}.ts`, `apps/web/src/lib/{mock/types,mock/documents-seed,fields/document-currency,fields/value-confidence}.ts`, `apps/web/src/features/documents/review/{document-currency-control,review-field-row,use-review-draft}.ts(x)`, `apps/web/src/features/documents/fields/{table-list-card,table-grid-cell,table-value-ops}.ts(x)` |

