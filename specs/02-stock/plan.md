# Plan: Stock

- Spec: specs/02-stock/spec.md

> A plan says HOW. Do not add new rules here. If a rule is missing, add it to the spec first.

## 1. Approach
Build Feature 2 inside `lib/ration-desk.ts` on the existing desk state and `emptyStock()` (all five items at 0). Add the stock constants (`ITEM_UNITS`, `LOW_STOCK_THRESHOLD = 10`, `PACKAGES`), a small `getPackage(members)` helper, validation helpers, and fill in `addStock`, `getStock` and `getLowStockItems` as pure rule functions: they return result objects, validate before changing anything, never throw for refused input, and never touch the screen. Build the client page `app/stock/page.tsx` with the add-stock form, stock table with units, low-stock warning list and package table. Tests come first in `tests/02-stock.test.ts`, one per automated acceptance criterion; R12-g (page layout) is a manual hand check. Existing Feature 1 behavior and all existing contract names stay unchanged.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Adds `ITEM_UNITS`, `LOW_STOCK_THRESHOLD`, `PACKAGES`, `getPackage`, internal stock checks, and real implementations of `addStock`, `getStock`, `getLowStockItems`; hardens saved-stock restore for R15 |
| `app/stock/page.tsx` | New | "use client" stock page: add-stock form, stock table with units, low-stock warning list and marker, package table; loads/saves through `createRationDesk()` / `getData()` |
| `tests/02-stock.test.ts` | New | One automated test per automated acceptance criterion, named with its ID; plus one saved-stock guard test for R15 |
| Existing Feature 1 files (`app/families/page.tsx`, `tests/01-families.test.ts`, `lib/ration-desk.ts` Feature 1 rules) | Unchanged behavior | Families rules, masked CNIC display and saved families stay exactly as they are |

## 3. Data
`getData()` returns the desk's saved state and `createRationDesk(saved)` takes it back. The shape stays the same; this feature fills and uses the `stock` part:

```ts
{
  families: [], // existing Feature 1 data, untouched
  stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 }, // whole numbers, 0 or more (R11, R15)
  rations: [], // untouched until Feature 3
  nextSlip: 1 // untouched until Feature 3
}
```

Rules for the data:
- `stock` always has exactly the five keys from `ITEMS`, in the fixed order flour, rice, sugar, oil, daal. A new desk starts every key at 0 (R11).
- `addStock` changes one key by adding a positive whole number, and only after every check passes. A refused call changes no key at all (R12, R15). Nothing in this feature subtracts from stock.
- `getStock()` and `getData()` return copies, so a caller cannot change desk state by editing the returned object. `getLowStockItems()` returns a new list.
- `readState` keeps saved stock values only when each one is a whole number that is 0 or more; a missing, negative or fractional saved value falls back to 0 so R15 also holds after reloading.
- Units follow R11: flour, rice, sugar and daal are `kg`; oil is `litres`. The low-stock threshold is 10 for every item (R14). Package quantities follow R13 exactly.
- The page persists the whole `DeskData` in `localStorage`. Both `/families` and `/stock` use the existing key `ration-desk-01-families` so there is one shared desk, and the stock page writes only after an `ok: true` result.

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `addStock(item, quantity)` | `item: string`, `quantity: number` | `Result`: `{ ok: true }` or `{ ok: false, error }` | R11, R12, R15 |
| `getStock()` | none | `Record<Item, number>` copy with all five items | R11, R15 |
| `getLowStockItems()` | none | `Item[]` of every item whose stock is 10 or less, in `ITEMS` order | R14 |
| `createRationDesk(saved?)` | `saved?: DeskData` | `RationDesk` with its own stock state, starting at 0 for all five items | R11, R15 |
| `getData()` | none | `DeskData` including a copy of the stock object | R11, R12, R15 |
| `readState(saved)` (internal) | `saved: DeskData` | desk state with only whole, non-negative saved stock values kept; anything else is 0 | R15 |
| `ITEM_UNITS` (exported constant) | none | `Record<Item, string>`: `kg` for flour, rice, sugar, daal; `litres` for oil | R11 |
| `LOW_STOCK_THRESHOLD` (exported constant) | none | `10` | R14 |
| `PACKAGES` (exported constant) | none | Small (1–4 members) and Large (5 or more) with the exact quantities for all five items | R13 |
| `getPackage(members)` (exported helper) | `members: number` | `{ name: "Small" \| "Large", items: Record<Item, number> }`; 5 or more is Large, otherwise Small | R13 |
| `checkStockItem(item)` (internal) | `item: string` | a clear error message, or `null` when the item is one of the five exact listed names | R11, R12 |
| `checkStockQuantity(quantity)` (internal) | `quantity: number` | a clear error message, or `null` when it is a whole number above 0 | R12 |
| `maskCnic`, `registerFamily`, `getFamily`, `distribute`, `getMonthlyReport` | unchanged | unchanged | Not this feature |

How `addStock` works: run `checkStockItem` first and `checkStockQuantity` second, keeping one clear message for each failed check in fixed order (joined with `\n`, same result shape as other rules). If any message exists, return `{ ok: false, error }` before touching `state.stock` (R12, R15). Only when both checks pass, add `quantity` to `state.stock[item]` and return `{ ok: true }`. The new constants and `getPackage` are additions only; the names, inputs and outputs listed in AGENTS.md section 10 do not change.

## 5. Screens
One page, `app/stock/page.tsx`, at `/stock` (no new home-page link is added unless the home page already has a link list; it does not):

- On load, `useEffect` reads the shared `localStorage` key, builds the desk with `createRationDesk(saved)`, and sets the stock table from `getStock()` and the low-stock list from `getLowStockItems()`.
- Add-stock form: an item dropdown built from `ITEMS`, showing each item with its unit from `ITEM_UNITS`; a quantity input (`type="number"`, `min={1}`, `step={1}`, required); and an "Add stock" button (R12-g).
- On a successful addition, save `desk.getData()` to `localStorage`, refresh the stock table and warning list, clear the quantity, and show a short notice such as "Added 10 kg of flour."
- On a refusal, show every returned error on its own line in an alert, do not write `localStorage`, and leave the stock table and warning list exactly as they were.
- Stock table: columns Item, Stock, Unit, Warning. Units come from `ITEM_UNITS`. The Warning column says "Low stock" when the item is in the low-stock list and is blank otherwise (R11, R14).
- Low-stock warning section: lists every item returned by `getLowStockItems()`, including items at 0, or says "No items are running low." when the list is empty. The table marker and the warning list both use the same `lowItems` state, filled only from `getLowStockItems()`, so they always agree (R14-f). The threshold is never recomputed or hardcoded in the page.
- Package information table: Package, Family size, Flour, Rice, Sugar, Oil, Daal, built from `PACKAGES` and `ITEM_UNITS`, showing Small (1–4 members) and Large (5 or more members) quantities with units (R13). Package numbers are not duplicated in the page.

## 6. Test plan
20 automated tests live in `tests/02-stock.test.ts` and import from `@/lib/ration-desk`: 19 cover the automated spec criteria, plus one saved-stock guard test for R15. Every refusal test snapshots the whole `desk.getData()` before the attempt, checks the error is non-empty, then checks the full snapshot is unchanged (all five stock values, families, rations and `nextSlip`). R12-g is a **manual hand check** on `/stock`, and the page-table/warning-list parts of R11-b and R14-f also get a manual visual check, because no DOM test tool (such as Testing Library or jsdom) is installed and adding one needs the user's approval (see AGENTS.md).

| Test name | Checks criterion | Test file |
|---|---|---|
| R11-a: a new desk has flour, rice, sugar, oil and daal all at 0 | R11-a | `tests/02-stock.test.ts` |
| R11-b: units are kg for flour, rice, sugar and daal and litres for oil; MANUAL check `/stock` table shows them | R11-b | `tests/02-stock.test.ts` + manual `/stock` check |
| R12-a: adding 1 kg of flour to 0 gives flour 1 and leaves the other four at 0 | R12-a | `tests/02-stock.test.ts` |
| R12-b: adding 10 kg of flour to 5 gives 15 | R12-b | `tests/02-stock.test.ts` |
| R12-c: adding quantity 0 is refused and the whole desk is unchanged | R12-c | `tests/02-stock.test.ts` |
| R12-d: adding quantity -5 is refused and the whole desk is unchanged | R12-d | `tests/02-stock.test.ts` |
| R12-e: adding quantity 2.5 is refused and the whole desk is unchanged | R12-e | `tests/02-stock.test.ts` |
| R12-f: adding unknown item "wheat" is refused and all stock stays 0 | R12-f | `tests/02-stock.test.ts` |
| R12-g: MANUAL hand check — `/stock` shows the add-stock form (item and quantity) and the stock table | R12-g | Manual check on `/stock` in `npm run dev` (no automated page test) |
| R13-a: getPackage(1) is Small with flour 10, rice 5, sugar 2, oil 2, daal 2 | R13-a | `tests/02-stock.test.ts` |
| R13-b: getPackage(4) is Small at the upper limit with the same Small quantities | R13-b | `tests/02-stock.test.ts` |
| R13-c: getPackage(5) is Large at the lower limit with flour 20, rice 10, sugar 4, oil 4, daal 4 | R13-c | `tests/02-stock.test.ts` |
| R14-a: stock exactly 10 is in getLowStockItems | R14-a | `tests/02-stock.test.ts` |
| R14-b: stock 11 is not in getLowStockItems | R14-b | `tests/02-stock.test.ts` |
| R14-c: stock 9 is in getLowStockItems | R14-c | `tests/02-stock.test.ts` |
| R14-d: stock 0 is in getLowStockItems | R14-d | `tests/02-stock.test.ts` |
| R14-e: all five items above 10 give an empty low-stock list | R14-e | `tests/02-stock.test.ts` |
| R14-f: flour 10 and rice 11 gives only `["flour"]`; MANUAL check table marks flour low, rice not low, and warning list matches | R14-f | `tests/02-stock.test.ts` + manual `/stock` check |
| R15-a: a new desk has no negative stock value | R15-a | `tests/02-stock.test.ts` |
| R15-b: refused additions leave every stock value exactly the same and none below 0 | R15-b | `tests/02-stock.test.ts` |
| R15 guard: restored negative or fractional saved stock falls back to 0 | R15 (reload safety) | `tests/02-stock.test.ts` |

## 7. Risks
- Off-by-one on R14: the warning applies when stock is `<= 10`, not `< 10`. Tests at 9, 10 and 11 catch it. Stock at 0 must warn too, so never use a truthy check like `if (stock)`; compare with `<=` explicitly.
- Validating the item after indexing `state.stock[item]` could add an unknown key like `wheat` or read `undefined`. Check the exact item name first, then add only to a known `Item`.
- Quantity checks must be strict: `Number.isInteger` rejects 2.5, `NaN` and `Infinity`; also reject 0 and negatives. Do not use `parseInt` alone, because it would turn 2.5 into 2 or accept `"2abc"`. An empty form number becomes 0 and must be refused by the rule.
- A refused addition must return before any mutation; the page must also skip `localStorage.setItem` when `ok` is false. The snapshot-based refusal tests will catch partial writes in the rules file.
- Saved data can contain a negative or fractional stock value from old or edited storage; without a guard in `readState`, `getStock()` could return below 0 and break R15. The guard test will catch it.
- Using a new `localStorage` key on `/stock` would split the desk data from the families page and hide saved families/stock from each other. Reuse `ration-desk-01-families`, and write only after a successful addition.
- The stock table's low marker and the warning list can disagree if the page checks the threshold itself. Both must read the same `lowItems` state from `getLowStockItems()`. Likewise, units and package quantities must come from `ITEM_UNITS` and `PACKAGES`, not be retyped in the page.
- R12-g is page-level and cannot be proven in the rules file. It stays a manual hand check in `npm run dev`; automating it would need a DOM test tool, which must be approved first.
