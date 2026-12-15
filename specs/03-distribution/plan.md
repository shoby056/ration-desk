# Plan: Distribution day

- Spec: specs/03-distribution/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

The spec marks three client-confirmed decisions (Q4 future-date rejection, Q6 show all applicable refusal errors, Q8 exact invalid-CNIC message) and documents proposed assumptions for the remaining decisions. Feature 3 is implemented and tested against those confirmed decisions and documented assumptions; the remaining assumptions still need client approval, so the spec stays Draft and no new rules are added here.

`distribute(cnic, date)` in `lib/ration-desk.ts` is a pure rule function that reuses existing family lookup, eligibility status, `getPackage`, stock and `maskCnic`. It gathers every applicable refusal error, one per line, and returns `{ ok: false, error }` without changing anything if any check fails. Only after every applicable check passes does it deduct all five package items, store one ration record with a simple sequential slip, advance the persisted slip counter and return `{ ok: true, slip, package }`.

`app/distribution/page.tsx` is a `"use client"` page with the CNIC field, an editable date field defaulting to today's local date, the "Give Ration" button, all refusal messages, the success slip with masked CNIC, and the stock and low-stock display. Automated tests live in `tests/03-distribution.test.ts`; S1–S6 remain manual browser checks because no DOM test tool is installed.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `specs/03-distribution/spec.md` | Changed | Records the client-confirmed decisions (Q4 future-date rejection, Q6 all applicable errors, Q8 exact invalid-CNIC message), keeps remaining assumptions clearly marked Proposed, and keeps Status Draft |
| `specs/03-distribution/plan.md` | Changed | Describes the implemented approach, data, functions, screens, tests and remaining risks |
| `specs/03-distribution/tasks.md` | Changed | Tracks actual completion and leaves client confirmation, manual re-checks and post-merge work open |
| `lib/ration-desk.ts` | Changed | Adds ration record type, slip helper, date/future-date checks, exact CNIC format check, eligibility, monthly, package and stock checks, all-applicable-error collection, atomic stock deduction, and the real `distribute`; existing Feature 1 and Feature 2 rules stay unchanged |
| `app/distribution/page.tsx` | New | "use client" distribution page: CNIC input, editable date field defaulting to today, "Give Ration" button, all refusal messages, success slip with masked CNIC and all five quantities, stock table and low-stock warnings |
| `tests/03-distribution.test.ts` | New | Automated tests named with criterion IDs, including confirmed decisions and documented assumptions; every refusal test snapshots the whole desk data to prove nothing changed |
| `app/families/page.tsx`, `app/stock/page.tsx`, `tests/01-families.test.ts`, `tests/02-stock.test.ts` | Unchanged | Existing features keep their behaviour; no changes are made to them |
| `app/page.tsx` | Unchanged | The home page has no link list, so no new link is added (same as Features 1 and 2) |

## 3. Data

`getData()` returns the desk's saved state and `createRationDesk(saved)` takes it back. The existing shape stays the same; this feature fills and uses `rations` and `nextSlip`:

```ts
{
  families: [ /* unchanged Feature 1 data */ ],
  stock: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 }, // Feature 2 data, unchanged shape
  rations: [
    {
      slip: "1", // simple sequential string per documented Q14-Q16 assumption
      cnic: "42101-1234567-1", // full value kept internally for lookup and later reports; never displayed unmasked (R9)
      date: "2026-12-14", // exact YYYY-MM-DD per documented Q3-Q4 assumptions
      packageName: "Small", // R13
      items: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } // R13, R19: copy of the package given
    }
  ],
  nextSlip: 2 // persists across reloads; starts at 1 and advances only after success (documented Q15-Q18 assumptions)
}
```

Rules for the data:

- A ration record is added only after a successful distribution. A refused request adds no record, deducts no stock and does not change the slip counter (R19, R20, S5, Q6).
- The family list is never changed by this feature. All five stock values remain whole numbers, 0 or more (R15, R20).
- `getData()` returns copies of the ration records and `nextSlip`; `createRationDesk(saved)` restores both so slips and history survive a reload (R21-d).
- The ration record stores the full CNIC internally so the family can be matched again and Feature 4 can use the history later; every display, slip and error message uses `maskCnic()` or omits the CNIC (R9).
- The ration record keeps its own copy of the package items and package name so it records exactly what was given (R13, R19).
- Monthly checks compare the entered date's calendar month (`YYYY-MM`) with stored ration dates for the same CNIC, so only successful handouts count (documented Q1, Q2, Q5 assumptions).

## 4. Functions

All existing `RationDesk` names, inputs and outputs stay exactly as given. New helpers are internal unless noted.

| Function | Input | Output | Rules |
|---|---|---|---|
| `distribute(cnic, date)` | `cnic: string`, `date: string` | `Result<{ slip: string; package: Record<Item, number> }>`: success returns the slip and the package given; refusal returns `{ ok: false, error }` | R16–R21, S4; future date (confirmed Q4), all applicable errors (confirmed Q6), malformed CNIC exact message (confirmed Q8) |
| `getFamily(cnic)` (existing) | `cnic: string` | the matching `Family`, or `undefined` | R17, R2, R7: exact CNIC lookup, no trimming |
| `checkDateFormat(date)` (internal) | `date: string` | an error message, or `null` for exact real `YYYY-MM-DD` | R18; documented Q3 |
| `checkFutureDate(date)` (internal) | `date: string` | an error message, or `null` when not later than today's local date | R18, confirmed Q4 |
| `checkCnic(cnic)` (internal, reused) | `cnic: string` | `"Invalid CNIC format."`, or `null` when exact 5-7-1 digits with dashes | R2, R17, confirmed Q8 |
| `checkEligibility(family)` (internal) | `Family` | an error message, or `null` when `family.status === "eligible"` | R16; distinct messages per documented Q9 |
| `checkMonthlyLimit(rations, cnic, date)` (internal) | stored rations, `cnic`, `date` | an error message, or `null` when no successful ration exists for that CNIC and calendar month | R18; documented Q1, Q2, Q5 |
| `checkStockForPackage(stock, items)` (internal) | current stock and package quantities | an error message naming every short item with need/have amounts, or `null` when every item is sufficient | R19; equality and wording per documented Q10–Q12 |
| `deductStock(stock, items)` (internal) | package quantities | updates stock, only called after every applicable check has passed | R20, R19, R15 |
| `makeSlip(nextSlip)` (internal) | current slip counter | string value for the slip | R21; simple sequential format per documented Q14–Q16 |
| `getPackage(members)` (existing) | `members: number` | `{ name: "Small" \| "Large", items }` | R13, R19: reused for package selection; quantities are not duplicated |
| `getStock()` (existing) | none | copy of all five stock values | R20, R11, R15 |
| `getLowStockItems()` (existing) | none | items at 10 or less, in `ITEMS` order | R14, S6 |
| `maskCnic(cnic)` (existing) | `cnic: string` | `42101-*******-1` | R9, S4 |
| `getData()` / `createRationDesk(saved)` (existing) | saved data or none | desk data including ration records and slip counter | R21-d, R19, R20 |
| `registerFamily`, `addStock`, `getMonthlyReport` (existing) | unchanged | unchanged | Not this feature |

How `distribute` works:

1. Gather applicable errors instead of stopping at the first: check date format, future date, CNIC format (exact confirmed Q8 message), exact CNIC registration, family eligibility, calendar-month limit when the date format is valid, and package stock sufficiency when a registered family's package is known. A malformed CNIC is never looked up as "not registered"; an unregistered CNIC has no package to check.
2. If any error applies, join all messages with newlines and return `{ ok: false, error }`. No stock value, ration record or slip counter has been changed.
3. Only when every applicable check passes, allocate the next slip, deduct all five package quantities from stock (R20), append one ration record, increment `nextSlip`, and return `{ ok: true, slip, package }`.

## 5. Screens

One new page, `app/distribution/page.tsx`, at `/distribution`. It uses the shared `localStorage` key `ration-desk-01-families` and loads the desk in `useEffect` with `createRationDesk(saved)`, like the families and stock pages, so it sees the same families and stock.

- **Form (S1, S2, S3):** CNIC input (text, required), editable date field prefilled with today's local date in `YYYY-MM-DD` form (documented Q19 assumption), and a button labelled "Give Ration".
- **On submit:** read the CNIC and date from the form and call `distribute(cnic, date)`.
- **On refusal (S5, S6-b):** split the returned error on newlines and show every applicable message in simple words, one per line; show no slip; do not write `localStorage`; leave the stock table and low-stock warnings unchanged. Never echo a full CNIC in a message (R9).
- **On success (S4, S6-a):** save `desk.getData()` to `localStorage`; refresh the stock table from `getStock()` and the warning list from `getLowStockItems()`; get the family with `getFamily(cnic)` and show the slip containing:
  - slip number from the returned `slip` (R21),
  - family name (`family.name`),
  - masked CNIC using `maskCnic(family.cnic)` (R9),
  - area (`family.area`),
  - the distribution date entered,
  - package size from `getPackage(family.members).name` (R13),
  - all five quantities from the returned package (flour, rice, sugar, oil, daal) with their units from `ITEM_UNITS` (R11, R13, R19).
- **Stock and warnings (S6):** show the stock table (Item, Stock, Unit, Warning) and the low-stock warning list. Both use the same `lowItems` state filled only from `getLowStockItems()`, so they always agree (R14). The threshold is never recomputed in the page.
- **CNIC rule (R9):** the full CNIC may appear only in the CNIC input while the volunteer is typing. It never appears in the slip, stock area, error messages or any other part of the page.
- Printing slips is not included.

## 6. Test plan

All automated tests live in `tests/03-distribution.test.ts` and import from `@/lib/ration-desk`. Tests fix the local desk clock at 2026-12-15 for deterministic date, future-date and calendar-month boundary checks. Each test name starts with its criterion ID. Every refusal test snapshots the whole `desk.getData()` before the attempt and checks the message and that the snapshot is unchanged (families, all five stock values, rations and `nextSlip`). There are 39 automated tests in this file; none are skipped.

S1–S6 are **manual hand checks** on `/distribution` in `npm run dev`, because no DOM test tool (such as Testing Library or jsdom) is installed and adding one needs the user's approval (see AGENTS.md).

| Test name | Checks criterion | Test file |
|---|---|---|
| R16-a: eligible family receives the Small package, ration record and slip | R16-a | `tests/03-distribution.test.ts` |
| R16-b: review family is refused with a clear message and nothing changes | R16-b | `tests/03-distribution.test.ts` |
| R16-c: not-eligible family is refused with a clear message and nothing changes | R16-c | `tests/03-distribution.test.ts` |
| R16-d: refused distribution adds no ration history | R16-d | `tests/03-distribution.test.ts` |
| R17-a: unregistered valid CNIC is refused and nothing changes | R17-a | `tests/03-distribution.test.ts` |
| R17-b: malformed unregistered CNIC shows exactly `Invalid CNIC format.` without echoing | R17-b | `tests/03-distribution.test.ts` |
| R17-c: registered CNIC with leading space shows exactly `Invalid CNIC format.` | R17-c | `tests/03-distribution.test.ts` |
| R17-d: unregistered CNIC refusal never contains the full CNIC | R17-d | `tests/03-distribution.test.ts` |
| R17-e: malformed CNIC variants show exact format error and never not registered | R17-e | `tests/03-distribution.test.ts` |
| R17-a/R18-h/Q6: unregistered CNIC with a future date shows both exact errors and no CNIC echo | R17-a, R18-h, Q6 | `tests/03-distribution.test.ts` |
| R18-a: second request later in the same month is refused and nothing changes | R18-a | `tests/03-distribution.test.ts` |
| R18-b: new calendar month allowed across Dec 31 to Jan 1 | R18-b | `tests/03-distribution.test.ts` |
| R18-c: same family refused twice from Dec 1 to Dec 31 | R18-c | `tests/03-distribution.test.ts` |
| R18-d: entered distribution date, not today, decides the month | R18-d | `tests/03-distribution.test.ts` |
| R18-e: refused shortage attempt does not count and later same-month retry succeeds | R18-e | `tests/03-distribution.test.ts` |
| R18-f: two different eligible families can both receive ration in the same month | R18-f | `tests/03-distribution.test.ts` |
| R18-g: empty, malformed, impossible and date-time inputs are refused with no change | R18-g | `tests/03-distribution.test.ts` |
| R18-g: valid backdated date is accepted when all other checks pass | R18-g | `tests/03-distribution.test.ts` |
| R18-h: future date is refused with clear future-date message and nothing changes | R18-h | `tests/03-distribution.test.ts` |
| R19-a: Small family with flour 9 is refused and nothing changes | R19-a | `tests/03-distribution.test.ts` |
| R19-b: Small family is refused when rice, sugar, oil or daal is short | R19-b | `tests/03-distribution.test.ts` |
| R19-c: 5-member Large family with flour 19 is refused | R19-c | `tests/03-distribution.test.ts` |
| R19-d: two or more short items refuse whole request with no partial deduction | R19-d | `tests/03-distribution.test.ts` |
| R19-e/R20-e: stock exactly equal to Small package is accepted and leaves 0 each | R19-e, R20-e | `tests/03-distribution.test.ts` |
| R19-e/R20-e: stock exactly equal to Large package is accepted and leaves 0 each | R19-e, R20-e | `tests/03-distribution.test.ts` |
| R19-f: stock one above the package is accepted and leaves 1 of each | R19-f | `tests/03-distribution.test.ts` |
| R19-g: review or not-eligible family with short stock shows both errors | R19-g | `tests/03-distribution.test.ts` |
| R19-g: future date, not-eligible status and short stock report all three errors | R19-g | `tests/03-distribution.test.ts` |
| R19-h: short-stock refusal names every short item with required and available amounts | R19-h | `tests/03-distribution.test.ts` |
| R20-a: Small distribution changes stock from 30/20/10/10/10 to 20/15/8/8/8 | R20-a | `tests/03-distribution.test.ts` |
| R20-b: Large distribution changes stock from 30 each to 10/20/26/26/26 | R20-b | `tests/03-distribution.test.ts` |
| R20-c: refused request leaves all five stock values unchanged | R20-c | `tests/03-distribution.test.ts` |
| R20-d: two Small distributions deduct cumulatively and accept exact boundary | R20-d | `tests/03-distribution.test.ts` |
| R20/S6: low-stock warnings update after success and stay unchanged after refusal | R20, S6 | `tests/03-distribution.test.ts` |
| R21-a/S4-a: first successful slip is 1, stored with all quantities, CNIC masked | R21-a, S4-a | `tests/03-distribution.test.ts` |
| R21-b: two successful rations get separate slips increasing by one | R21-b | `tests/03-distribution.test.ts` |
| R21-c: refused attempts never consume a slip number | R21-c | `tests/03-distribution.test.ts` |
| R21-d: slip and counter survive save/reload and numbering continues | R21-d | `tests/03-distribution.test.ts` |
| R21-e: slip numbering continues across month and year boundary without resetting | R21-e | `tests/03-distribution.test.ts` |
| S1-a: MANUAL — distribution page shows a CNIC input field | S1-a | Manual check on `/distribution` |
| S2-a: MANUAL — date field is prefilled with today's local date and editable | S2-a | Manual check on `/distribution` |
| S3-a: MANUAL — "Give Ration" button is shown and submits CNIC and date | S3-a | Manual check on `/distribution` |
| S4-a: MANUAL — slip shows slip number, name, masked CNIC, area, date, package size and all five quantities | S4-a | Manual check on `/distribution` |
| S4-b: MANUAL — full CNIC never appears on the slip or page | S4-b | Manual check on `/distribution` |
| S5-a: MANUAL — refusal shows all applicable messages, no slip, and changes nothing | S5-a | Manual check on `/distribution` |
| S6-a: MANUAL — stock and low warnings update after a Small distribution | S6-a | Manual check on `/distribution` |
| S6-b: MANUAL — refused distribution leaves stock display and warnings unchanged | S6-b | Manual check on `/distribution` |

## 7. Risks

- **Pending client approval:** Q1, Q2, Q3, the backdated/calendar-only part of Q4, Q5, Q9–Q19 remain proposed assumptions. Code and tests follow the documented assumptions for now; if the client changes any decision, update the spec first, then tests and code, and keep the spec Draft until all decisions are confirmed.
- **All-applicable error collection:** never return early after an earlier failure. Missing an eligibility or stock error when another check also fails would break confirmed Q6; keep the multi-error tests and snapshot checks.
- **Malformed CNIC message:** confirmed Q8 requires exactly `Invalid CNIC format.` and forbids showing "not registered" for malformed input. Keep CNIC format validation ahead of lookup and never echo the input (R9).
- **Future dates:** confirmed Q4 rejects dates later than today's local date. Date comparisons use fixed-width `YYYY-MM-DD` strings with a local date helper to avoid timezone drift.
- **Partial changes on refusal:** deducting stock, appending a ration or advancing the slip counter before all checks pass would break R19 ("change nothing"). Run all checks first and keep the snapshot-based refusal tests.
- **Exact-equality boundary:** documented Q11 assumes stock equal to the package is sufficient; tests cover exact, one below and one above. Confirm with the client before changing the comparison.
- **Date and month logic:** calendar month, entered-date matching, date validation and backdated dates are documented assumptions. Tests fix the local clock and cover month/year boundaries.
- **Slip numbering assumptions:** simple sequential format, start at 1, increment-only-on-success, persistence and no reset are documented Q14–Q18 assumptions. Keep slip allocation in one helper; a refusal must not advance the counter.
- **Full CNIC leaks:** a ration record stores the full CNIC internally, so it is easy to print it by mistake. Use `maskCnic()` for the slip and omit or mask CNICs in every message; S4-b and the R9/R17 tests check this.
- **Contract change:** the existing `distribute` return shape is fixed at `{ ok: true, slip, package }`. The slip needs family name and area, so the page reads the family with `getFamily(cnic)` after success instead of changing the return shape.
- **Storage split:** using a new `localStorage` key would hide the saved families and stock. Reuse `ration-desk-01-families` and write only after a successful distribution, as the stock page does.
- **Warnings out of step with stock:** the stock table and warning list can disagree if the page recomputes the threshold. Both must use the same `lowItems` state from `getLowStockItems()` and refresh after success.
- **Manual screen checks:** no DOM test tool is installed, so S1–S6 remain manual browser checks. They must be repeated after the distribution refusal and date behavior changes.

## 8. Change 1: Volunteer Name

### 8.1 Approach for V1–V6

This change follows the spec-first Change 1 rules (V1–V6) and keeps the existing Feature 3 plan, rules and behavior unchanged except where Volunteer Name directly affects them. The existing `distribute` flow still gathers every applicable error, returns `{ ok: false, error }` without changing anything when refused, and only changes stock, ration records and the slip counter after every check passes.

| Rule | Implementation approach |
|---|---|
| V1 | Add a Volunteer Name text input to the existing distribution form. |
| V2 | Add a required-name check before any successful mutation. Trim the entered value first, then refuse an empty result with a clear message such as `Volunteer name is required.` The name check runs with the other applicable checks so a refusal shows all applicable messages, one per line. |
| V3 | Use the trimmed value for validation and for every later use; a value containing only spaces trims to empty and is refused. |
| V4 | Extend the distribution rule input with the Volunteer Name and store the trimmed value on each successful ration record. `getData()` and `createRationDesk(saved)` preserve it with the existing ration history. |
| V5 | Return the saved trimmed name with the successful result, or read it from the created record, and add a volunteer name line to the success slip. The fixed existing result fields keep working alongside it. |
| V6 | Validate the volunteer name before any stock deduction, ration record append or slip counter increment. On any refusal, return before mutating state so nothing is saved and no distribution record is created or modified. |

### 8.2 Affected form, validation, record, slip and tests

- **Form (`app/distribution/page.tsx`):** add a labelled Volunteer Name input with its value in page state, send it with the CNIC and date when "Give Ration" is pressed, clear or keep it consistently with the existing form behavior, and render the volunteer name on the successful slip.
- **Validation (`lib/ration-desk.ts`):** extend `distribute` to accept the Volunteer Name input, trim leading and trailing whitespace before validation, collect the required-name error with the other applicable errors, and avoid any trimming of existing CNIC behavior (R2/R17 stay unchanged).
- **Distribution record (`lib/ration-desk.ts`):** add a `volunteerName` field to `RationRecord`, store only the trimmed name on success, keep old saved records safe when loaded, and keep returning copies from `getData()`.
- **Successful slip (`app/distribution/page.tsx`):** show the saved volunteer name alongside slip number, family name, masked CNIC, area, date, package size and all five quantities; never show the full CNIC (R9).
- **Refused path (`lib/ration-desk.ts`):** every error path, including the new missing-name error, returns before stock, ration list or slip counter changes; a refused distribution leaves no saved volunteer name.
- **Tests (`tests/03-distribution.test.ts`):** update existing success calls to include a valid Volunteer Name without weakening any existing assertion, and add at least three new tests covering C1-a to C1-f: required input (manual screen check), empty and whitespace-only refusal with snapshot unchanged, trimming before save, saved name on the successful record, name shown on slip (manual screen check), and refusal for an existing reason with a valid name still changing nothing. Every refusal test snapshots the whole desk data and checks it is unchanged.

### 8.3 Risk notes for Change 1

- **Volunteer Name is not a replacement for CNIC trimming:** only the volunteer name is trimmed; CNIC matching and format validation stay exact (R2, R17, Q8).
- **Refusal must stay atomic:** the missing-name check must run before any stock deduction, record append or slip counter change, and must preserve all existing applicable errors.
- **Saved data compatibility:** previously saved ration records may not have a `volunteerName`; loading them must not throw or alter existing stock, families or slip numbering.
- **Manual checks:** C1-a and C1-e require browser verification on `/distribution`, and the existing S1–S6 manual checks must be repeated with the new input.
