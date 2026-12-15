# Plan: Register families

- Spec: specs/01-families/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build the whole feature in `lib/ration-desk.ts` first as pure rule functions that never touch the screen and never throw. Each check returns a message; `registerFamily` runs every check, collects all messages, and only saves when the list is empty (R10). The status comes from one small function that divides income by members with no rounding (R8). The page in `app/families/page.tsx` is a client component that shows the form, prints every error on its own line, and lists saved families with `maskCnic()` (R9). Tests come first, one test per acceptance criterion, all in `tests/01-families.test.ts`.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | All Feature 1 rules: name, CNIC, phone, area, members, income, duplicates, status, masking, desk state |
| `app/families/page.tsx` | New | "use client" page: register form, one error per line, status message, list of families with masked CNIC |
| `tests/01-families.test.ts` | New | One test per acceptance criterion in the spec, named with its ID |
| `lib/ration-desk.ts` (stock, distribute, report) | Unchanged this feature | Stay as stubs until Features 2, 3 and 4 |

## 3. Data
`getData()` returns the desk's saved state and `createRationDesk(saved)` takes it back. The shape inside `DeskData` for this feature:

```ts
{
  families: [
    {
      name: "Ayesha Bibi",      // trimmed (R1)
      cnic: "42101-1234567-1",  // validated, stored exactly as typed (R2, R7)
      phone: "03001234567",     // validated (R3)
      area: "Orangi",           // one of the five names (R4)
      members: 4,               // 1–20 (R5)
      income: 20000,            // whole rupees, 0 or more (R6)
      status: "eligible"        // from income ÷ members (R8)
    }
  ],
  stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 }, // untouched until Feature 2
  rations: [],                                             // untouched until Feature 3
  nextSlip: 1                                              // untouched until Feature 2/3
}
```

Rules for the data: families are kept in the order they were registered (R7 comparisons use the exact stored CNIC text). Nothing is written when any check fails (R10). `createRationDesk()` with no saved data starts with an empty `families` list. The page keeps this state in `localStorage` and nothing else.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `maskCnic(cnic)` | `cnic: string` | `string` like `42101-*******-1` | R9 |
| `createRationDesk(saved?)` | `saved?: DeskData` | `RationDesk` with its own state | R1–R10 (own state, R7 duplicate list, R10 no partial saves) |
| `registerFamily(input)` | `FamilyInput` | `Result<{ status: Status }>` | R1, R2, R3, R4, R5, R6, R8, R10 |
| `getFamily(cnic)` | Input: `cnic: string` | Output: the `Family`, or `undefined` when no family has that CNIC | R7 (look up the stored CNIC), R9 (page masks before display) |
| `getData()` | none | `DeskData` | R1–R8 (the saved fields), R10 (only saved families are returned) |
| `trimName(name)` (internal) | `name: string` | `string` | R1 |
| `checkName(name)` (internal) | `name: string` | an error message, or `null` when valid | R1 |
| `checkCnic(cnic)` (internal) | `cnic: string` | an error message, or `null` when valid | R2, R9 (generic message, no echo) |
| `checkPhone(phone)` (internal) | `phone: string` | an error message, or `null` when valid | R3 |
| `checkArea(area)` (internal) | `area: string` | an error message, or `null` when valid | R4 |
| `checkMembers(members)` (internal) | `members: number` | an error message, or `null` when valid | R5 |
| `checkIncome(income)` (internal) | `income: number` | an error message, or `null` when valid | R6 |
| `getStatus(income, members)` (internal) | `income: number`, `members: number` | one of the three statuses: `"eligible"`, `"review"`, `"not_eligible"` (shown on screen as eligible / review / not eligible) | R8 |
| `addStock`, `getStock`, `getLowStockItems`, `distribute`, `getMonthlyReport` | unchanged | unchanged | Not this feature |

## 5. Screens
One page, `app/families/page.tsx` (linked from the home page only if the home page already has a link list; the page itself is the feature page):

- Form fields: head of family name (text), CNIC (text), phone (text), area (dropdown with the five names), family members (number), monthly income (number).
- "Register family" button. On a refused input, show every error, one per line, from the single error text (R10). On success, clear the form and show "Saved" plus the status in plain words: eligible, needs review, or not eligible (R8).
- Below the form, a list of saved families: name, masked CNIC, area, members, status. No full CNIC anywhere on the page outside the CNIC input itself (R9).
- The page reads saved data in `useEffect` with `createRationDesk(getData())` and writes back after each successful registration (R10: nothing is written on a refusal).

## 6. Test plan
66 criteria are automated in `tests/01-families.test.ts`, which imports from `@/lib/ration-desk`; each test name starts with its criterion ID. R9-e is a **manual hand check** on the page, because no DOM test tool (such as Testing Library or jsdom) is installed and adding one needs the user's approval (see AGENTS.md).

| Test name | Checks criterion | Test file |
|---|---|---|
| R1-a: saves a family with a valid name | R1-a | `tests/01-families.test.ts` |
| R1-b: refuses an empty name and saves nothing | R1-b | `tests/01-families.test.ts` |
| R1-c: refuses a name of three spaces | R1-c | `tests/01-families.test.ts` |
| R1-d: trims outer spaces from the name | R1-d | `tests/01-families.test.ts` |
| R1-e: accepts a one-letter name | R1-e | `tests/01-families.test.ts` |
| R1-f: accepts digits and punctuation in the name | R1-f | `tests/01-families.test.ts` |
| R1-g: keeps double spaces inside the name | R1-g | `tests/01-families.test.ts` |
| R2-a: accepts CNIC 42101-1234567-1 | R2-a | `tests/01-families.test.ts` |
| R2-b: refuses a CNIC without dashes | R2-b | `tests/01-families.test.ts` |
| R2-c: refuses a 4-digit first group | R2-c | `tests/01-families.test.ts` |
| R2-d: refuses a 6-digit middle group | R2-d | `tests/01-families.test.ts` |
| R2-e: refuses a 2-digit last group | R2-e | `tests/01-families.test.ts` |
| R2-f: refuses a letter in the last group | R2-f | `tests/01-families.test.ts` |
| R2-g: refuses a leading space in the CNIC | R2-g | `tests/01-families.test.ts` |
| R2-h: refuses a trailing space in the CNIC | R2-h | `tests/01-families.test.ts` |
| R2-i: says "Invalid CNIC format." and does not echo the value | R2-i | `tests/01-families.test.ts` |
| R3-a: accepts phone 03001234567 | R3-a | `tests/01-families.test.ts` |
| R3-b: refuses a 10-digit phone | R3-b | `tests/01-families.test.ts` |
| R3-c: refuses a 12-digit phone | R3-c | `tests/01-families.test.ts` |
| R3-d: refuses a phone not starting with 03 | R3-d | `tests/01-families.test.ts` |
| R3-e: refuses dashes in the phone | R3-e | `tests/01-families.test.ts` |
| R3-f: refuses spaces in the phone | R3-f | `tests/01-families.test.ts` |
| R3-g: refuses a letter in the phone | R3-g | `tests/01-families.test.ts` |
| R4-a: accepts Orangi | R4-a | `tests/01-families.test.ts` |
| R4-b: refuses lowercase orangi | R4-b | `tests/01-families.test.ts` |
| R4-c: refuses ORANGI | R4-c | `tests/01-families.test.ts` |
| R4-d: refuses Saddar | R4-d | `tests/01-families.test.ts` |
| R4-e: accepts Naya Nazimabad | R4-e | `tests/01-families.test.ts` |
| R4-f: refuses a leading space in the area | R4-f | `tests/01-families.test.ts` |
| R4-g: accepts Korangi | R4-g | `tests/01-families.test.ts` |
| R4-h: accepts Lyari | R4-h | `tests/01-families.test.ts` |
| R4-i: accepts Malir | R4-i | `tests/01-families.test.ts` |
| R5-a: accepts 1 member | R5-a | `tests/01-families.test.ts` |
| R5-b: accepts 20 members | R5-b | `tests/01-families.test.ts` |
| R5-c: refuses 0 members | R5-c | `tests/01-families.test.ts` |
| R5-d: refuses 21 members | R5-d | `tests/01-families.test.ts` |
| R5-e: refuses 2.5 members | R5-e | `tests/01-families.test.ts` |
| R6-a: accepts income 0 with 1 member | R6-a | `tests/01-families.test.ts` |
| R6-b: refuses income -1 | R6-b | `tests/01-families.test.ts` |
| R6-c: refuses income 1500.5 | R6-c | `tests/01-families.test.ts` |
| R6-d: accepts income 1500 | R6-d | `tests/01-families.test.ts` |
| R6-e: accepts 10,000,000 with 1 member as not eligible | R6-e | `tests/01-families.test.ts` |
| R6-f: accepts 20 members with 0 income as eligible | R6-f | `tests/01-families.test.ts` |
| R7-a: refuses a duplicate CNIC and keeps 1 family | R7-a | `tests/01-families.test.ts` |
| R7-b: accepts a CNIC that differs in the last digit | R7-b | `tests/01-families.test.ts` |
| R7-c: refuses a duplicate even with a new name and phone | R7-c | `tests/01-families.test.ts` |
| R7-d: gives only the format error for a badly formatted saved CNIC | R7-d | `tests/01-families.test.ts` |
| R8-a: 8,000 with 1 member is eligible | R8-a | `tests/01-families.test.ts` |
| R8-b: 7,999 with 1 member is eligible | R8-b | `tests/01-families.test.ts` |
| R8-c: 8,001 with 1 member is review | R8-c | `tests/01-families.test.ts` |
| R8-d: 12,000 with 1 member is review | R8-d | `tests/01-families.test.ts` |
| R8-e: 11,999 with 1 member is review | R8-e | `tests/01-families.test.ts` |
| R8-f: 12,001 with 1 member is not eligible | R8-f | `tests/01-families.test.ts` |
| R8-g: 16,001 with 2 members is review (8,000.50 kept) | R8-g | `tests/01-families.test.ts` |
| R8-h: 24,001 with 2 members is not eligible | R8-h | `tests/01-families.test.ts` |
| R8-i: 160,000 with 20 members is eligible | R8-i | `tests/01-families.test.ts` |
| R8-j: 160,001 with 20 members is review | R8-j | `tests/01-families.test.ts` |
| R9-a: masks 42101-1234567-1 as 42101-*******-1 | R9-a | `tests/01-families.test.ts` |
| R9-b: masks two CNICs that differ in the last digit | R9-b | `tests/01-families.test.ts` |
| R9-c: shows no full CNIC in a list of 3 families | R9-c | `tests/01-families.test.ts` |
| R9-d: the duplicate error uses the masked CNIC | R9-d | `tests/01-families.test.ts` |
| R9-e: MANUAL hand check — the typed CNIC appears only in the input box | R9-e | Manual check on `/families` in `npm run dev` (no automated page test) |
| R10-a: a bad phone gives a phone error and saves nothing | R10-a | `tests/01-families.test.ts` |
| R10-b: a bad area and bad members give two error lines | R10-b | `tests/01-families.test.ts` |
| R10-c: six bad fields give six error lines and save nothing | R10-c | `tests/01-families.test.ts` |
| R10-d: a corrected retry saves once and raises the count by 1 | R10-d | `tests/01-families.test.ts` |
| R10-e: a duplicate plus a bad phone gives two error lines | R10-e | `tests/01-families.test.ts` |

## 7. Risks
- Dividing income by members can produce long floats (16001 ÷ 2 = 8000.5). Use a plain division and compare the exact number; never `Math.round`, and never compare formatted strings.
- It is easy to trim the CNIC, phone or area by habit. Only `trimName` may trim; the other three must match exactly, and the negative tests (R2-g, R2-h, R3-e, R3-f, R4-f) will catch it.
- Running the duplicate check before the format check would break R7-d. Order: format first, then duplicate.
- Collecting errors in a `Set` would reorder or drop lines. Collect them in a fixed order in an array and join with `\n`.
- `maskCnic` could leak the digits if it splices by character count on a badly shaped string. Since only valid CNICs are stored, mask at fixed positions and test with a short string separately.
- Saving to `localStorage` before the check result is known would break R10. Save only inside the `ok: true` branch.
- R9-e is page-level and cannot be proven in the rules file. It is a manual hand check in `npm run dev`: type a CNIC and confirm it shows only in the input box, never in the list or messages. Making it automated would need a DOM test tool, which must be approved first.
- 66 automated tests in one file can get slow to read. Group them with `describe` blocks per rule for clarity.
