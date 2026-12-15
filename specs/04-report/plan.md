# Plan: Monthly report

- Spec: specs/04-report/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach

Feature 4 is still governed by **Draft** spec `specs/04-report/spec.md`. Client questions Q1–Q5 remain **Proposed / Pending Client Approval**; no proposed assumption is treated as approved. This plan follows the documented proposed defaults so work can proceed, but any client change must be made in the spec first, then in the tests and code.

`getMonthlyReport(month)` in `lib/ration-desk.ts` is the pure rule function for R22–R25. It filters successful ration records by the exact selected calendar month and year, counts total families served and area counts, sums the recorded package quantities for each of the five stock items, and returns the full CNIC list of eligible families not served in registration order. Every area and stock item is initialised to 0 before summing. The report function never mutates families, stock, rations or slip numbering.

A new pure helper, `makeMonthlyReportCsv(month, report, getFamily)`, builds the proposed CSV filename and content for R26, using `maskCnic()` so the output contains only masked CNICs. The page `app/report/page.tsx` is a `"use client"` page at `/report` that loads the shared desk from `localStorage` in `useEffect`, shows the month picker and all report sections, and triggers a browser download of the CSV. Automated tests live in `tests/04-report.test.ts`; S1–S7 and the real browser download are manual checks because no DOM test tool is installed.

## 2. Files

| File | New or changed | What it does |
|---|---|---|
| `specs/04-report/spec.md` | Unchanged | Remains Status Draft with Q1–Q5 marked proposed and pending client approval |
| `specs/04-report/plan.md` | Changed | This implementation plan for R22–R26 |
| `specs/04-report/tasks.md` | Changed | Ordered, test-first task list with the pending-client-decision gate |
| `lib/ration-desk.ts` | Changed | Implements real `getMonthlyReport(month)`, adds small report validation helpers and the pure `makeMonthlyReportCsv` helper with internal CSV escaping; existing Feature 1–3 rules stay unchanged |
| `app/report/page.tsx` | New | `"use client"` monthly report page at `/report`: shared desk load, month picker, total, area table, stock-used table, masked not-served list, empty/validation states and Download CSV button |
| `tests/04-report.test.ts` | New | Unit tests named with R22–R26 criterion IDs plus guards for invalid month and read-only behaviour; no DOM tool is added |
| `app/families/page.tsx`, `app/stock/page.tsx`, `app/distribution/page.tsx` | Unchanged | Existing pages and behaviour stay as they are |
| `tests/01-families.test.ts`, `tests/02-stock.test.ts`, `tests/03-distribution.test.ts` | Unchanged | Existing tests must stay green |
| `app/page.tsx` | Unchanged | The home page has no link list in this project, so no new link is added (same as earlier features) |

No new package, test library or storage key is introduced.

## 3. Data

No new persisted field is added. The report reads the existing saved desk shape produced by `getData()` and restored by `createRationDesk(saved)`:

```ts
{
  families: [
    {
      name: "Ayesha Bibi",
      cnic: "42101-1234567-1", // full CNIC kept internally; never shown unmasked (R9)
      phone: "03001234567",
      area: "Orangi",
      members: 4,
      income: 20000,
      status: "eligible" // R8
    }
    // ...more registered families in registration order
  ],
  stock: { flour: 80, rice: 45, sugar: 22, oil: 22, daal: 22 }, // current balance only, not used as stock used
  rations: [
    {
      slip: "1",
      cnic: "42101-1234567-1",
      date: "2026-12-05", // entered YYYY-MM-DD date, used for exact month/year filtering
      packageName: "Small",
      items: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } // recorded package quantities
    }
    // ...only successful distributions appear here (Feature 3)
  ],
  nextSlip: 2
}
```

`getMonthlyReport(month)` returns the existing fixed `MonthlyReport` shape. For the example above plus another eligible family served in `2026-12`, an unserved eligible family, and review/not-eligible families:

```ts
{
  familiesServed: 2,
  byArea: {
    "Naya Nazimabad": 0,
    Orangi: 1,
    Korangi: 1,
    Lyari: 0,
    Malir: 0
  },
  stockUsed: { flour: 30, rice: 15, sugar: 6, oil: 6, daal: 6 },
  notServed: ["42101-3333333-3"] // full CNIC list internally, in registration order
}
```

Rules for the data:

- **No writes:** `getMonthlyReport` and `makeMonthlyReportCsv` are read-only and return new objects/strings. The report page never calls `registerFamily`, `addStock`, `distribute` or `localStorage.setItem`, so viewing or downloading changes no family, stock, ration record or slip number.
- **Exact month/year match:** A ration counts only when its stored `date` is a valid `YYYY-MM-DD` string and `date.slice(0, 7) === month`, where `month` is a valid `YYYY-MM` calendar month. This excludes previous/next months and the same month in another year, and includes the first and last day of the selected month.
- **Successful distributions only:** Only records in `state.rations` are considered. Refused attempts have no ration record and never affect any section.
- **R22 total:** `familiesServed` is the number of valid successful distributions in the selected month.
- **R23 areas:** `byArea` is built from `AREAS` in fixed order and starts every area at 0. Each valid distribution in the month adds 1 to the area of the registered family matched by `ration.cnic`; families with no ration are not counted.
- **R24 stock used:** `stockUsed` is built from `ITEMS` in fixed order and starts every item at 0. Each valid distribution in the month adds the quantity recorded in that ration's own `items` copy for every item. It is not current stock, not a stock-balance difference and not a stock addition.
- **R25 not served:** Iterate `state.families` in registration order and include `family.cnic` only when `family.status === "eligible"` and no counted ration in the selected month has that CNIC. Review and not-eligible families are never included. The returned `MonthlyReport` keeps full CNICs internally because of the fixed contract; the page and CSV helper convert them with `getFamily` + `maskCnic` before display or output.
- **All keys always present:** Even when the month has no distributions, `byArea` has all five areas at 0 and `stockUsed` has all five items at 0. `notServed` then contains every currently eligible family, or is empty when none exist.
- **Defensive reading of saved data:** A malformed month returns a safe zero report with all areas/items at 0 and empty `notServed`. A saved ration with an invalid date, missing matching family, unknown area or non-numeric/invalid item quantity is skipped as a whole so all sections use the same record set; no error is thrown and no saved data is changed.
- **CSV generated on demand:** CSV content is not stored in `localStorage`; `makeMonthlyReportCsv` builds it from the current report and family lookup when the volunteer clicks Download CSV. Its proposed structure and example are in `specs/04-report/spec.md` Section 3 (Q5).

## 4. Functions

All existing `RationDesk` names, inputs and outputs stay exactly as given. New helpers are internal unless marked exported.

| Function | Input | Output | Rules |
|---|---|---|---|
| `getMonthlyReport(month)` | `month: string` in `YYYY-MM` form | `MonthlyReport`: `familiesServed`, all five `byArea` keys, all five `stockUsed` keys, and `notServed` CNIC list in registration order | R22–R25, R4, R8, R9, R11, R13, R18; proposed Q1–Q4 |
| `isValidReportMonth(month)` (new, exported helper) | `month: string` | `true` only for exact `YYYY-MM` with month `01`–`12`; otherwise `false` | Q1 validation; used by `getMonthlyReport` and the page |
| `makeEmptyReport()` (internal) | none | a new zeroed `MonthlyReport` with all five areas, all five items and empty `notServed` | R22–R25 zero-month fallback, Q4 |
| `isValidRationInMonth(ration, month, families)` (internal) | saved ration record, valid `month`, registered family list | `true` when the ration date is exact valid `YYYY-MM-DD` in the selected month and the record has a matching registered family, valid area and valid package quantities | R22–R25; proposed Q1/Q2 |
| `makeMonthlyReportCsv(month, report, getFamily)` (new, exported pure helper) | `month: string`, `report: MonthlyReport`, `getFamily: (cnic: string) => Family \| undefined` | `{ filename: string; content: string }`; filename `ration-report-YYYY-MM.csv`; CSV rows in the proposed Q5 order | R26, R9; proposed Q4/Q5 |
| `escapeCsvField(value, forceQuotes?)` (internal) | string or number value, optional always-quote flag | CSV-safe field: quoted when forced or when it contains comma, double quote, CR or LF; internal double quotes doubled | R26-f; proposed Q5 |
| `maskCnic(cnic)` (existing) | `cnic: string` | masked CNIC `42101-*******-1` | R9, R25-g, R26-c |
| `getFamily(cnic)` (existing) | `cnic: string` | family record or `undefined`, used to get the name and area for report rows | R25, R26-c |
| `AREAS`, `ITEMS`, `ITEM_UNITS` (existing) | none | fixed area list, fixed item list and units | R4, R11, R23, R24 |
| `createRationDesk`, `getData`, `registerFamily`, `addStock`, `getStock`, `getLowStockItems`, `getPackage`, `distribute` | unchanged | unchanged | Existing Features 1–3 stay unchanged |

How `getMonthlyReport(month)` works:

1. If `isValidReportMonth(month)` is false, return `makeEmptyReport()` immediately. No throw, no state change.
2. Start from `makeEmptyReport()` so all five areas and all five items exist at 0.
3. Walk `state.rations` and keep only records accepted by `isValidRationInMonth(ration, month)`: exact valid date with `date.slice(0, 7) === month`, a registered family matching `ration.cnic`, a valid area in `AREAS`, and finite non-negative numeric quantities for all five items. Refused attempts are not in `state.rations`, so they cannot count.
4. For each valid ration, increment `familiesServed` by 1, add 1 to `byArea[family.area]`, and add each item quantity from `ration.items` to `stockUsed[item]`.
5. Record the served CNICs from that same valid set. Then walk `state.families` in registration order and push `family.cnic` into `notServed` when `family.status === "eligible"` and the CNIC is not in the served set.
6. Return a fresh report object. The desk state is never edited.

How `makeMonthlyReportCsv(month, report, getFamily)` works:

1. Build `filename` as `ration-report-${month}.csv`.
2. Start with header `section,label,value,unit,name,masked_cnic`, then the report month row, summary total, all five area rows in `AREAS` order, and all five stock-used rows in `ITEMS` order using the fixed item labels Flour, Rice, Sugar, Oil and Daal and units from `ITEM_UNITS`.
3. For each CNIC in `report.notServed` in order, look up the family name with `getFamily(cnic)`, mask the CNIC with `maskCnic(cnic)`, and add a `not_served` row. The `name` field is always double-quoted; internal double quotes are doubled by `escapeCsvField`. Other fields are quoted only when needed. Never write the raw `cnic` into the CSV.
4. Join rows with `\n` and return `{ filename, content }`. If a lookup is missing, use an empty name rather than exposing any CNIC or throwing. The helper does not read or write storage.

## 5. Screens

One new page, `app/report/page.tsx`, at `/report`. It is a `"use client"` page using the existing shared `localStorage` key `ration-desk-01-families`, matching the families, stock and distribution pages.

- **Load (S1):** In `useEffect`, read the shared key (returning `undefined` on missing or bad JSON, like the other pages), create the desk with `createRationDesk(saved)`, store it in a ref, set the month to the current local `YYYY-MM`, and compute the first report. Never read `localStorage` during render.
- **Month picker (S1):** A labelled `<input type="month">` showing the selected `YYYY-MM`; it defaults to the current local month and is editable. Changing the month recomputes `desk.getMonthlyReport(month)` and updates every section. No browser storage is written. Native month values are `YYYY-MM`; `isValidReportMonth` guards empty or malformed values.
- **Total families served (S2):** Show `Total families served` with `report.familiesServed` (R22).
- **Area-wise table (S3):** Columns Area and Families served; rows for every area in `AREAS` order from `report.byArea`, showing 0 where none were served (R23).
- **Stock-used table (S4):** Columns Item, Used and Unit; rows for every item in `ITEMS` order from `report.stockUsed` with units from `ITEM_UNITS`, showing 0 where none was used (R24).
- **Eligible families not served (S5, R9, R25-g):** Table or list with Name and CNIC columns; for each CNIC in `report.notServed` in returned order, look up the family with `desk.getFamily(cnic)` and show `family.name` and `maskCnic(cnic)`. Never render the raw `cnic` anywhere on the page. When the list is empty, show a clear empty message instead of rows.
- **Download CSV button (S6, R26):** Button labelled `Download CSV`. On click, build `{ filename, content }` with `makeMonthlyReportCsv(month, report, (cnic) => desk.getFamily(cnic))`, create a `text/csv;charset=utf-8` Blob, create a temporary object URL and anchor with `download = filename`, click it, and revoke the URL. No data is saved or changed.
- **Zero-distribution month (S7, Q4):** The page still renders the full report: total 0, all five area rows at 0, all five stock-used rows at 0, all eligible families in not-served (or the empty message), and a working Download CSV button producing the zero-month CSV.
- **Validation and error states:** If the month is empty or invalid (for example the picker is cleared), show a clear message that a month is needed, do not show a misleading report or download, and do not throw. If there is no saved desk or saved data is corrupt, `createRationDesk(undefined)` yields a valid empty desk and the report shows zeros and the empty not-served message rather than crashing.
- **Read-only:** The page never writes `localStorage`, never calls a distribution or stock action, and never changes slip numbering.
- **Not included:** printing, PDF/Excel export, custom date ranges, charts, editing families or distributions, and any full CNIC display.

## 6. Test plan

All automated tests will live in `tests/04-report.test.ts` and import from `@/lib/ration-desk`. Tests will fix a local clock late enough to distribute into both `2026-12` and `2027-01` (for example `2027-02-15 12:00` local with `vi.useFakeTimers()` and `vi.setSystemTime`), and will build desks through the existing family, stock and distribution rules so each scenario follows Feature 1–3 behaviour. Tests will check all five area keys and all five item keys explicitly, including zeros, and will check returned CNIC lists plus CSV output for masking.

There will be **31 automated tests planned** in `tests/04-report.test.ts`: 29 criterion tests for R22–R26 plus 2 guard tests (invalid/missing month and read-only behaviour). R25-g (screen masking), S1–S7, and the real browser file download are **manual checks** on `/report` because no DOM test tool is installed and adding one needs approval.

| Test name | Checks criterion | Test file |
|---|---|---|
| R22-a: total families served counts two successful distributions in selected month | R22-a | `tests/04-report.test.ts` |
| R22-b: refused distribution attempts are not counted | R22-b | `tests/04-report.test.ts` |
| R22-c: previous month's distribution is excluded from total | R22-c | `tests/04-report.test.ts` |
| R22-d: December and January distributions are counted in separate years | R22-d | `tests/04-report.test.ts` |
| R22-e: a month with no distributions reports total 0 | R22-e | `tests/04-report.test.ts` |
| R22-f: first and last day of month count and adjacent months do not | R22-f | `tests/04-report.test.ts` |
| R23-a: area table includes all five areas with zero counts | R23-a | `tests/04-report.test.ts` |
| R23-b: multiple families in the same area are summed | R23-b | `tests/04-report.test.ts` |
| R23-c: previous month's area distribution is excluded | R23-c | `tests/04-report.test.ts` |
| R23-d: zero-distribution month returns every area at 0 | R23-d | `tests/04-report.test.ts` |
| R24-a: stock used sums Small and Large package quantities | R24-a | `tests/04-report.test.ts` |
| R24-b: later stock additions are not counted as stock used | R24-b | `tests/04-report.test.ts` |
| R24-c: previous month's package is excluded from stock used | R24-c | `tests/04-report.test.ts` |
| R24-d: zero-distribution month returns every stock item at 0 | R24-d | `tests/04-report.test.ts` |
| R24-e: stock used respects the December/January year boundary | R24-e | `tests/04-report.test.ts` |
| R25-a: eligible unserved family is in the not-served list | R25-a | `tests/04-report.test.ts` |
| R25-b: eligible served family is not in the not-served list | R25-b | `tests/04-report.test.ts` |
| R25-c: review and not-eligible families are excluded from the not-served list | R25-c | `tests/04-report.test.ts` |
| R25-d: family served only in another month is not served in the selected month | R25-d | `tests/04-report.test.ts` |
| R25-e: zero-distribution month lists all eligible families as not served | R25-e | `tests/04-report.test.ts` |
| R25-e/empty: desk with no eligible families returns an empty not-served list | R25-e | `tests/04-report.test.ts` |
| R25-f: not-served list preserves registration order | R25-f | `tests/04-report.test.ts` |
| R25-h: not-served list respects the December/January year boundary | R25-h | `tests/04-report.test.ts` |
| R26-a: CSV filename is `ration-report-YYYY-MM.csv` | R26-a | `tests/04-report.test.ts` |
| R26-b: CSV rows match the proposed structure in fixed order | R26-b | `tests/04-report.test.ts` |
| R26-c: CSV has name and masked CNIC but no full CNIC, phone or income | R26-c | `tests/04-report.test.ts` |
| R26-d: zero-distribution month CSV still has all zero rows and not-served rows | R26-d | `tests/04-report.test.ts` |
| R26-e: changing month changes filename and excludes the prior month's data | R26-e | `tests/04-report.test.ts` |
| R26-f: CSV quotes names containing a comma and double quote correctly | R26-f | `tests/04-report.test.ts` |
| Guard: invalid or missing report month returns a safe zero report without throwing | Validation guard | `tests/04-report.test.ts` |
| Guard: viewing report and building CSV does not mutate desk data | Read-only guard | `tests/04-report.test.ts` |
| R25-g: MANUAL — report screen shows masked CNICs only and no full CNIC anywhere | R25-g | Manual check on `/report` in `npm run dev` |
| S1-a: MANUAL — month picker is shown, prefilled with current local month and editable | S1-a | Manual check on `/report` in `npm run dev` |
| S2-a: MANUAL — Total families served is displayed with the correct number | S2-a | Manual check on `/report` in `npm run dev` |
| S3-a: MANUAL — area table shows all five areas, including zeros | S3-a | Manual check on `/report` in `npm run dev` |
| S4-a: MANUAL — stock-used table shows all five items with units, including zeros | S4-a | Manual check on `/report` in `npm run dev` |
| S5-a: MANUAL — not-served list shows name and masked CNIC, never the full CNIC | S5-a | Manual check on `/report` in `npm run dev` |
| S6-a: MANUAL — Download CSV button is shown | S6-a | Manual check on `/report` in `npm run dev` |
| S7-a: MANUAL — changing to a zero-distribution month updates all sections and CSV | S7-a | Manual check on `/report` in `npm run dev` |
| R26-a/b/c/d/f: MANUAL — clicking Download CSV downloads the named file with the expected rows, zero-month content, quoting and no full CNIC | R26-a, R26-b, R26-c, R26-d, R26-f | Manual check on `/report` in `npm run dev` |

## 7. Validation and error-handling plan

- **Invalid or empty month:** `isValidReportMonth` accepts only exact `YYYY-MM` with month `01`–`12`. `getMonthlyReport` returns `makeEmptyReport()` for anything else; the page shows a clear message and avoids a misleading report/download. The guard test covers the rule function and the manual check covers a cleared picker.
- **Refused or malformed records:** Refused handouts never create ration records. For malformed saved rations, only records with an exact valid date in the selected month, a matching registered family, a valid area and finite non-negative numeric quantities for all five items are counted; invalid records are skipped so sections stay consistent and no exception is thrown.
- **Empty desk and zero months:** Missing or corrupt `localStorage` data creates an empty desk. Zero distributions always return all five areas and all five items at 0, an empty or fully eligible not-served list, and a valid zero-month CSV. No empty-array or null-access crash is allowed.
- **CSV escaping:** `escapeCsvField` doubles internal double quotes and quotes fields containing comma, quote or line break; not-served names are always quoted. Missing family lookup yields a blank name, never an unmasked CNIC.
- **No DOM tool:** Page interaction and actual browser download remain manual checks rather than adding a test dependency without approval.

## 8. Risks

- **Pending client approval:** Q1–Q5 remain proposed assumptions. Code and tests will follow the documented defaults, but the spec stays Draft until the client approves them. If any answer changes, update the spec first, then tests and code, and do not silently treat assumptions as confirmed.
- **Month/year filtering errors:** Using `Date` parsing or comparing only month numbers can shift dates across timezones or mix `2026-12` with `2027-12`. Filter by exact `YYYY-MM-DD` string prefix against the validated `YYYY-MM`, and keep boundary tests for Dec 31/Jan 1 and first/last day.
- **Counting the wrong source:** Stock used must come from recorded ration `items`, not current stock or a stock-balance difference; otherwise stock additions or reload order would change the report. Refused attempts must never appear because they have no ration record.
- **Missing zero rows:** Building area or stock objects only from served records would hide zero areas/items. Always start from `makeEmptyReport()` built from `AREAS` and `ITEMS`, and keep explicit zero tests.
- **CNIC leaks:** The fixed `MonthlyReport` contract returns full CNICs in `notServed`, so the page and CSV helper must always pass them through `getFamily` and `maskCnic` and never interpolate raw CNICs. R25-g and R26-c tests/manual checks protect this.
- **CSV quoting:** Family names may contain commas or double quotes. Use one escaping helper, always quote the not-served name field, and keep R26-f plus the manual download check.
- **Stale report after month change:** Every section and the CSV must derive from the same `report` state for the currently selected month. Recompute on every month change and reuse the same report for download; do not cache stale counts.
- **Accidental writes:** The report is read-only. Do not save to `localStorage` or call distribution/stock functions from `/report`; the read-only guard test and manual reload check catch accidental changes.
- **Manual checks only:** No DOM test tool is installed, so S1–S7, the masked not-served display and the real file download must be checked by hand in `npm run dev`. Do not claim those checks passed until they are run.
