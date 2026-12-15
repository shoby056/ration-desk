# Spec: Distribution day

- Feature: 03 Distribution
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal

Volunteers hand out monthly ration at the desk. They need to find the family by CNIC, enter their volunteer name, refuse anyone who should not get ration or has already received it this month, check that the whole package is in stock before handing anything out, reduce stock, and give every ration a slip number. Each successful ration records the volunteer who distributed it and shows that volunteer name on the slip. Every refused request must leave the desk exactly as it was.

## 2. User stories

- As a volunteer, I want to enter a family's CNIC, the distribution date and my volunteer name and give ration with one action, so that distribution day is quick and recorded.
- As a volunteer, I want an unregistered CNIC, a review or not-eligible family, a family that already received this month's ration, and short stock refused with a clear, simple message, so that I know why ration cannot be given.
- As a supervisor, I want each successful ration record and slip to show the volunteer who distributed it, so that I know who gave the ration.
- As a volunteer, I want an eligible family to receive exactly the package for its size, so that every family gets the right quantity.
- As a volunteer, I want stock to go down when ration is given and the low-stock warnings to update, so that the stock figures match what is on the shelf.
- As a volunteer, I want a slip after a successful distribution showing the ration details with a masked CNIC, so that the handout can be identified without showing the full CNIC.
- As a supervisor, I want a refused handout to change nothing, so that stock, ration records and slip numbers stay correct.

## 3. Rules

### Exact rules from CLIENT-BRIEF.md

- **R16:** Only eligible families get ration. Review and not-eligible families are refused with a clear message.
- **R17:** A CNIC that is not registered is refused.
- **R18:** A family gets ration only once a month.
- **R19:** The family gets the package for its size. If any item is not enough, refuse and change nothing.
- **R20:** Giving ration reduces the stock.
- **R21:** Every ration gets a slip number.

### Change 1: Volunteer Name (2026-12-15)

- **V1:** The Distribution form has a Volunteer Name input.
- **V2:** Volunteer Name is required. An empty or whitespace-only Volunteer Name is refused with a clear message saying the volunteer name is required, and nothing changes.
- **V3:** Leading and trailing whitespace is trimmed from Volunteer Name before validation and before saving.
- **V4:** The trimmed Volunteer Name is saved with each successful distribution record.
- **V5:** The successful distribution slip shows the saved Volunteer Name.
- **V6:** A refused distribution must not save a Volunteer Name or create or modify a distribution record.

### Related existing rules (used by this feature, not changed)

- **R2, R7:** Registration validates the exact CNIC format first, and CNIC lookup uses exact stored text without trimming. A malformed or spaced CNIC fails format validation and is never looked up or reported as not registered.
- **R8:** Family status is decided by income per person: up to Rs 8,000 is **eligible**; above Rs 8,000 up to Rs 12,000 is **review**; above Rs 12,000 is **not eligible**.
- **R9:** Never show a full CNIC on any screen. Show a valid CNIC as `42101-*******-1`. Error messages and the slip must also follow this rule.
- **R13:** The package is chosen by family size:

  | Package | Family size | Flour | Rice | Sugar | Oil | Daal |
  |---|---|---|---|---|---|---|
  | Small | 1 to 4 members | 10 | 5 | 2 | 2 | 2 |
  | Large | 5 or more members | 20 | 10 | 4 | 4 | 4 |

- **R14:** A low-stock warning is shown when an item's stock is 10 or less, including 0. Stock above 10 does not show a warning.
- **R15:** Stock can never go below 0.

### Client-confirmed decisions (2026-12-15)

These three decisions are confirmed by the client. Every other pending decision remains a proposed assumption below.

- **Q8 (R17):** An incorrectly formatted CNIC must show exactly: "Invalid CNIC format." A malformed CNIC must never show "CNIC not registered" / "This CNIC is not registered." because format validation fails before registration lookup.
- **Q4, future-date part (R18):** Ration must not be distributed for a future date (a date later than today's local date). Future dates are rejected with a clear message and nothing changes. The backdated-date and calendar-date-only parts of Q4 remain proposed below.
- **Q6 (R16, R17, R19):** Never stop at the first failed check. Show all applicable refusal errors together, one per line. For example, if a family is not eligible and stock is also insufficient, both the eligibility error and the stock error are shown. Any refused request adds no ration record, reduces no stock and changes no slip number. **Q7 is covered by this rule and is not a separate pending decision:** an earlier refusal never hides another applicable stock or eligibility error.

### Proposed assumptions for pending decisions (not client-confirmed)

These assumptions record recommended decisions still awaiting client approval. They are not confirmed client answers, so the spec remains Draft until the client approves them.

- **R18 (Q1–Q3, Q4 remainder, Q5):** A month is a calendar month. The entered distribution date decides the month. Dates use exact `YYYY-MM-DD` format and must be real calendar dates; empty, malformed and impossible dates are refused. Backdated dates are allowed, and the month is based only on the calendar date with no time-of-day or timezone cut-off. Only successful handouts count as a monthly ration; refused attempts do not count.
- **R16, R17, R19 (Q9, Q10):** Review and not-eligible families get distinct messages. Short-stock messages name every insufficient item and show required versus available amounts.
- **R19 (Q11–Q13):** Stock exactly equal to the package requirement is sufficient. Low-stock warnings do not block a handout while the required quantity is available. A shortage refuses the whole handout with no partial deduction, substitution, reservation, ration record or slip use.
- **R21 (Q14–Q18):** Slips are simple sequential numbers starting at 1, increasing by 1 only after a successful distribution. Numbering continues across months and reloads. Refused attempts never consume a slip number.

### Screen requirements

- **S1:** The distribution page has a CNIC input field.
- **S2 (Proposed):** The distribution page has a date field that defaults to today's local date in `YYYY-MM-DD` format and is editable (proposed assumptions for Q3 and Q19).
- **S3:** The distribution page has a "Give Ration" button that submits the CNIC, date and Volunteer Name for distribution.
- **S4:** After a successful distribution, a slip is shown containing: the slip number, family name, masked CNIC, area, date, volunteer name, package size, and all five ration quantities (flour, rice, sugar, oil and daal) for that package.
- **S5 (Client-confirmed Q6):** A refused distribution shows all applicable refusal messages in simple words, one per line, and no slip is shown.
- **S6:** After a successful distribution, the stock display and low-stock warnings update to reflect the reduced stock.
- **S7 (Change 1):** The distribution page has a Volunteer Name input field.

> Proposed assumptions are not confirmed client answers. The spec remains Draft until client approval of all remaining decisions.

## 4. Acceptance criteria

> In every refusal criterion below, "nothing changes" means the family list, all five stock values, the ration records, any saved volunteer names and the slip number/counter are exactly the same as before the attempt.
>
> Criteria marked **Client-confirmed** use the three confirmed decisions above. Criteria marked **Proposed** use proposed assumptions still awaiting client approval. The spec remains Draft.
>
> Change 1 adds a required Volunteer Name to every distribution. Existing success criteria below apply with a valid Volunteer Name entered; the Volunteer Name-specific criteria are under Change 1.

### R16 — Eligibility

- **R16-a:** Given registered eligible family "Ayesha Bibi" with 4 members and income Rs 20,000 (Small package), and stock flour 30, rice 30, sugar 30, oil 30, daal 30, when ration is distributed for `2026-12-14`, then it is accepted, the ration is recorded, the Small package is given, stock is reduced, and a slip number is issued.
- **R16-b (Proposed, Q9):** Given a registered review family with 1 member and income Rs 10,000, and enough stock for every item, when ration is distributed, then it is refused with a clear message saying the family needs supervisor review, and nothing changes.
- **R16-c (Proposed, Q9):** Given a registered not-eligible family with 1 member and income Rs 13,000, and enough stock for every item, when ration is distributed, then it is refused with a clear message saying the family is not eligible, and nothing changes.
- **R16-d:** Given the same eligible family in R16-a, when it is checked after a refused distribution, then no ration has been added to its history.

### R17 — CNIC lookup

- **R17-a:** Given the valid CNIC `42101-7654321-9` is not registered and stock is sufficient, when ration is distributed to it, then it is refused with a clear message that the CNIC is not registered, and nothing changes.
- **R17-b (Client-confirmed Q8):** Given an unregistered but badly formatted CNIC `4210112345671`, when ration is distributed, then it is refused with exactly "Invalid CNIC format.", nothing changes, and the message does not contain the full CNIC (R9).
- **R17-c (Client-confirmed Q8):** Given `42101-1234567-1` is registered, when ration is requested with ` 42101-1234567-1` (leading space), then it is refused with exactly "Invalid CNIC format." because the format is invalid, and nothing changes.
- **R17-d:** Given a CNIC that is not registered, when a refusal message is shown, then the full CNIC does not appear anywhere in the message (R9).
- **R17-e (Client-confirmed Q8):** Given any malformed CNIC (for example missing dashes, wrong digit counts, letters, or extra spaces), when ration is distributed, then the refusal includes exactly "Invalid CNIC format." and never says the CNIC is not registered, and nothing changes.

### R18 — Once a month

- **R18-a (Proposed, Q1/Q2):** Given a family successfully received ration on `2026-12-05`, when it requests ration again later in the same calendar month on a non-future date with stock available (for example `2026-12-12` when today is `2026-12-15`), then it is refused with a clear message that the family already received this month's ration, and nothing changes.
- **R18-b (Proposed, Q1):** Given a family received ration on `2026-12-31`, when it requests ration on `2027-01-01` (assuming that date is not in the future), then it is accepted because the month is a calendar month and the month and year changed.
- **R18-c (Proposed, Q1):** Given a family received ration on `2026-12-01`, when it requests ration on `2026-12-31` with stock available (assuming that date is not in the future), then it is refused as already received in the same calendar month.
- **R18-d (Proposed, Q2):** The entered distribution date decides the month, not today's date. Given a family received ration with entered date `2026-11-15` and today is `2026-12-15`, when a new request is entered with date `2026-11-20`, then it is refused as already received in November; a request entered with date `2026-12-01` is in a different month and is not blocked by the monthly limit.
- **R18-e (Proposed, Q5):** Given a family's attempt on `2026-12-10` was refused only because stock was short, when stock is added and the family returns on `2026-12-12`, then it is accepted because refused attempts do not count as distributions.
- **R18-f:** Given two different eligible families, when both receive ration in the same month and stock is sufficient, then both are accepted.
- **R18-g (Proposed, Q3/Q4 remainder):** Given an empty, malformed or impossible date, when ration is distributed, then it is refused with a clear date message and nothing changes. A valid backdated `YYYY-MM-DD` date is allowed and accepted when all other checks pass.
- **R18-h (Client-confirmed Q4):** Given an eligible family and sufficient stock, when ration is distributed for a future date later than today's local date, then it is refused with a clear message mentioning the future date, and nothing changes.

### R19 — Package and stock sufficiency

- **R19-a:** Given a 4-member Small family and stock flour 9, rice 5, sugar 2, oil 2, daal 2 (flour one short), when ration is distributed, then it is refused with a clear message and nothing changes: no item is deducted, no ration is recorded and no slip number is issued.
- **R19-b:** Given a Small family with stock sufficient for the other four items and one of these shortages in turn, when ration is distributed, then it is refused and nothing changes: rice 4, sugar 1, oil 1, or daal 1.
- **R19-c:** Given a 5-member Large family and stock flour 19, rice 10, sugar 4, oil 4, daal 4 (enough for Small, one short for Large), when ration is distributed, then it is refused and nothing changes.
- **R19-d:** Given a Small family and two or more items are short, when ration is distributed, then it is refused, no item is partly deducted, no ration is recorded and no slip number is issued.
- **R19-e (Proposed, Q11):** Given a Small family and stock exactly equal to the Small package (flour 10, rice 5, sugar 2, oil 2, daal 2), when ration is distributed, then it is accepted, the Small package is given, and each stock value becomes 0.
- **R19-f:** Given a Small family and stock flour 11, rice 6, sugar 3, oil 3, daal 3 (one above the Small package for every item), when ration is distributed, then it is accepted, each item is reduced by the Small package, and flour, rice, sugar, oil and daal each become 1.
- **R19-g (Client-confirmed Q6):** Given more than one refusal applies (for example a review or not-eligible family with short stock, or a future date with eligibility and stock failures), when ration is requested, then every applicable refusal message is shown together, one per line, and nothing changes.
- **R19-h (Proposed, Q10):** Given a short-stock refusal, the message names every insufficient item and shows the required versus available amounts, and nothing changes.

### R20 — Stock reduction

- **R20-a:** Given stock flour 30, rice 20, sugar 10, oil 10, daal 10, when a Small family receives ration, then stock becomes flour 20, rice 15, sugar 8, oil 8, daal 8.
- **R20-b:** Given stock 30 for every item, when a Large family receives ration, then stock becomes flour 10, rice 20, sugar 26, oil 26, daal 26.
- **R20-c:** Given any refused request, when stock is checked afterwards, then all five stock values are exactly the same as before the attempt.
- **R20-d:** Given stock 20 for every item, when two Small families receive ration one after the other, then after the first distribution stock is flour 10, rice 15, sugar 18, oil 18, daal 18, and after the second it is flour 0, rice 10, sugar 16, oil 16, daal 16.
- **R20-e (Proposed, Q11):** Given stock exactly equal to the package, when the distribution succeeds, then stock becomes 0 for each package item and never goes below 0 (R15).

### R21 — Slip number

- **R21-a (Proposed, Q14/Q15):** Given a successful distribution, when it completes, then it returns a non-empty simple sequential slip number (starting at 1 for the first successful ration) and that slip number is stored with the ration.
- **R21-b (Proposed, Q16):** Given two successful rations for the same desk, their slip numbers are different and increase by one only after each successful distribution (for example `1`, then `2`).
- **R21-c (Proposed, Q18):** Given a refused request, it does not consume a slip number; the next successful ration gets the next unused number, and nothing changes on a refusal.
- **R21-d (Proposed, Q17):** Given a ration was given, when the saved desk is loaded again, then the issued slip number is still recorded and numbering continues from the saved next number, increasing by one after the next successful distribution.
- **R21-e (Proposed, Q17):** Given a ration was given in one month, when the next ration is given in the next month, slip numbering continues without resetting.

### S1–S6 — Screen requirements

- **S1-a:** Given the distribution page is open, then a CNIC input field is shown.
- **S2-a (Proposed, Q3/Q19):** Given the distribution page is opened on a fresh load, then a date field is shown prefilled with today's local date in `YYYY-MM-DD` format, and the volunteer may edit it.
- **S3-a:** Given the distribution page is open, then a button labelled "Give Ration" is shown, and pressing it submits the entered CNIC, date and Volunteer Name.
- **S4-a:** Given the eligible family "Ayesha Bibi" with CNIC `42101-1234567-1`, area "Orangi", 4 members (Small package), enough stock, distribution date `2026-12-14`, and Volunteer Name `"Fatima Khan"`, when ration is given, then the slip shows: the slip number, "Ayesha Bibi", `42101-*******-1`, "Orangi", `2026-12-14`, "Fatima Khan", "Small", flour 10, rice 5, sugar 2, oil 2 and daal 2.
- **S4-b:** Given a successful distribution slip is shown, then the full CNIC `42101-1234567-1` does not appear anywhere on the slip or page (R9).
- **S5-a (Client-confirmed Q6):** Given a refused distribution, then the page shows all applicable refusal messages in simple words, one per line, no slip is shown, and stock and slip numbering are unchanged.
- **S6-a:** Given stock flour 20, rice 15, sugar 12, oil 12, daal 12 (no low-stock warnings), when a Small family receives ration, then the stock display shows flour 10, rice 10, sugar 10, oil 10, daal 10, and the low-stock warnings now include all five items (R14).
- **S6-b:** Given a refused distribution, then the stock display and low-stock warnings remain exactly as they were.

### Change 1 — Volunteer Name

- **C1-a:** Given the distribution page is open, then a Volunteer Name input field is shown.
- **C1-b:** Given an otherwise valid distribution request and Volunteer Name is empty, when ration is distributed, then it is refused with a clear message saying the volunteer name is required, and nothing changes.
- **C1-c:** Given an otherwise valid distribution request and Volunteer Name is only spaces (for example `"   "`), when ration is distributed, then it is refused with a clear message saying the volunteer name is required, and nothing changes.
- **C1-d:** Given an otherwise valid distribution request and Volunteer Name is `"  Fatima Khan  "`, when ration is distributed, then it succeeds and the saved distribution record contains the volunteer name `"Fatima Khan"` with leading and trailing spaces removed.
- **C1-e:** Given a successful distribution by Volunteer Name `"Fatima Khan"`, then the slip shows the volunteer name `"Fatima Khan"`.
- **C1-f:** Given Volunteer Name `"Fatima Khan"` is entered for an otherwise valid request that is refused for an existing reason (for example a review family, already received this month, a future date or short stock), when ration is distributed, then no Volunteer Name is saved, no distribution record is created or modified, and nothing changes.

## 5. Edge cases

- Stock exactly equal to the package is sufficient (proposed assumption, Q11); the handout is accepted and the item becomes 0.
- One short item blocks the whole handout: no partial package, no deduction from any item, no ration record and no slip number (R19; proposed assumption, Q13). When stock is short, every insufficient item is named with its required and available amounts (proposed assumption, Q10).
- A family of 4 members gets Small; a family of 5 gets Large (R13). Stock that is enough for Small is not enough for Large.
- Stock at or below the low-stock warning level (10 or less, R14) is not by itself a shortage if the required package quantity is available; a low-stock warning does not block a handout (proposed assumption, Q12).
- After a successful handout, stock may become 0 or reach the low-stock warning level; this is allowed and the warning follows the stock rules (R14, R15).
- Stock at 0 for any item is less than the smallest package quantity, so that item makes the package short.
- Two different families may each receive ration in the same month.
- A family that received ration in one calendar month may receive again in the next month (proposed assumption, Q1).
- A refused attempt changes nothing and does not count as the family's monthly ration (proposed assumption, Q5).
- A refused attempt does not consume a slip number (proposed assumption, Q18).
- CNIC matching is exact and the CNIC is never trimmed. A malformed CNIC (including extra spaces, missing dashes, wrong digit counts or letters) fails format validation, shows exactly "Invalid CNIC format." and is never looked up or reported as "This CNIC is not registered." (client-confirmed Q8). Only a well-formed but unregistered CNIC is refused as not registered (R17).
- Because a malformed or unregistered CNIC has no registered family, its family size and package are unknown; the stock check cannot be evaluated for it and only the CNIC error (plus any date error) is shown.
- No error message, slip or other screen output ever contains a full CNIC (R9).
- A request can fail more than one check at once; all applicable refusal errors are shown together, one per line (client-confirmed Q6). An earlier failure does not hide another applicable error (for example, not-eligible and short stock both appear, or a future date and not-eligible status and short stock all appear).
- An empty, malformed or impossible date is refused with a clear date message (proposed assumption, Q3); a valid backdated date is allowed (proposed assumption, Q4 remainder); a future date later than today's local date is refused with a clear message (client-confirmed Q4).
- A review family never receives ration in this feature; there is no supervisor approval step.
- Saved desk data keeps its stock, ration history and slip numbering after reload; separate desks do not share data.
- The date field is prefilled with today's local date in `YYYY-MM-DD` format and is editable (proposed assumption, Q19).
- A Volunteer Name is trimmed at the start and end before it is checked and saved; an empty or whitespace-only Volunteer Name is refused and changes nothing (Change 1).
- Each successful distribution record keeps its own trimmed Volunteer Name and the slip shows that name (Change 1).
- A refused distribution never saves the entered Volunteer Name or creates or modifies a distribution record (Change 1).

## 6. Not included

- Monthly report and CSV download (Feature 4)
- Supervisor approving a review family or changing a family's status
- Editing or deleting families
- Adding stock or changing stock rules (Feature 2), other than reducing stock when ration is given
- Cancelling or undoing a handout, returning ration, or restoring stock
- Editing or deleting a ration record or slip
- Partial packages, substituting one item for another, credit or backorders
- Printing slips
- SMS or WhatsApp messages
- Payments or money collection

## 7. Questions and client answers

> Entries marked **Client-confirmed** are confirmed client decisions. All other entries are **proposed assumptions pending client approval**, not confirmed client answers. The spec remains Draft until all pending decisions are confirmed.

| ID | Question | Decision or proposed assumption |
|---|---|---|
| **Monthly limit and date boundaries (R18)** | | |
| Q1 | Is "once a month" a calendar month (1st through the last day of the same month and year), or a rolling period such as 30 days? | **Proposed:** Calendar month: 1st through the last day of the same month and year. |
| Q2 | Which date decides the month: the distribution date entered for this ration, or today's date? | **Proposed:** The entered distribution date decides the month. |
| Q3 | What date format and validation apply? Is exactly `YYYY-MM-DD` required? Should empty, malformed or impossible dates (for example `2026-02-30`) and dates with a time be refused, and with what clear message? | **Proposed:** Exact `YYYY-MM-DD` format. Empty, malformed, impossible dates (including dates with a time) are refused with a clear date message. |
| Q4 | Are future-dated or backdated distributions allowed? Is the month based only on the calendar date, with no time-of-day or timezone cut-off? | **Client-confirmed:** Ration must not be distributed for a future date (later than today's local date); future dates are rejected with a clear message. **Proposed (pending approval):** Backdated dates are allowed, and the month is based only on the calendar date with no time-of-day or timezone cut-off. |
| Q5 | Does only a successful handout count as "got ration this month", so a family refused earlier for shortage may return later in the same month? | **Proposed:** Only a successful handout counts. A family refused earlier for shortage may return later in the same month. |
| **Refusal messages (R16, R17, R19)** | | |
| Q6 | When more than one refusal applies, should the desk show only one error or every applicable error? | **Client-confirmed:** Never stop at the first failed check. Show all applicable refusal errors together, one per line (for example, not eligible and insufficient stock both appear). No ration record, stock deduction or slip number change when refused. |
| Q7 | Should stock sufficiency be checked for a family already refused for registration, eligibility or already-received reasons, or does the earlier refusal win even when stock is also short? | **Covered by client-confirmed Q6; not a separate pending decision:** all applicable errors are shown together, including eligibility and short stock; the earlier refusal does not hide the stock error. For a malformed or unregistered CNIC, no family package exists, so the stock check is not applicable. |
| Q8 | For an unregistered CNIC that is also badly formatted (for example no dashes or with spaces), should the message say "not registered" or "invalid CNIC format"? | **Client-confirmed:** Invalid CNIC format must show exactly "Invalid CNIC format." A malformed CNIC must never show "CNIC not registered" / "This CNIC is not registered." |
| Q9 | Should review and not-eligible families get distinct messages that state their status in plain words (for example "needs supervisor review" and "not eligible")? | **Proposed:** Distinct messages for review ("needs supervisor review") and not-eligible ("not eligible") families. |
| Q10 | When stock is short, must the message name every short item and show required versus available amounts, or is any clear "not enough stock" message acceptable? | **Proposed:** The short-stock message names every insufficient item and shows the required versus available quantity for each. |
| **Stock sufficiency (R19, R20)** | | |
| Q11 | Is stock exactly equal to the required quantity enough? For example, Small needs 10 flour and stock is exactly 10: is ration given and flour becomes 0? | **Proposed:** Yes, exact equality is sufficient; the ration is given and stock becomes 0 for each package item. |
| Q12 | Does a low-stock warning (stock 10 or less, R14) ever block a distribution while the required quantity is actually available? | **Proposed:** No, a low-stock warning does not block a distribution while the required quantity is available. |
| Q13 | When any item is short, confirm there is never a partial handout, substitute item, reservation or negative stock, and no ration record is created (scope of "change nothing" in R19). | **Proposed:** No partial handout, substitution, reservation, negative stock, ration record or slip use on a shortage. |
| **Slip numbering (R21)** | | |
| Q14 | What is the exact slip number format: plain number (`1`, `2`), zero-padded (`0001`), or prefixed (`RD-0001`, `2026-0001`)? Does it include a year or month? | **Proposed:** Simple sequential number without prefix or padding (for example `1`, `2`); no year or month in the slip number. |
| Q15 | At what number does numbering start? (The current desk skeleton starts its slip counter at 1; is that intended?) | **Proposed:** The first successful slip starts at 1. |
| Q16 | Must every slip number be unique for the whole desk, increasing by one for each successful ration? Or may slip numbers repeat? | **Proposed:** Unique per desk and increases by 1 only after each successful distribution. |
| Q17 | Does numbering continue across months and after saving/reloading, or reset each month or year? If it resets, exactly when? | **Proposed:** Numbering continues across months and after saving/reloading; it never resets monthly or yearly. |
| Q18 | Does a refused attempt consume a slip number, or does the next successful ration get the next unused number? | **Proposed:** A refused attempt never consumes a slip number; the next successful ration gets the next unused number. |
| **Date field on screen (S2)** | | |
| Q19 | May the volunteer change the date prefilled with today's date, or is it fixed to today? | **Proposed:** The date field is editable and defaults to today's local date in `YYYY-MM-DD` format. |

## 8. Change log

- v1 (2026-12-15): first draft using the spec template; exact rules R16–R21, related existing rules, screen requirements S1–S6, draft acceptance criteria, TBD questions
- v2 (2026-12-15): recorded proposed assumptions for Q1–Q19, completed related criteria and edge cases, and updated S2/S5; marked assumptions as pending client approval and kept status Draft
- v3 (2026-12-15): recorded three client-confirmed decisions (Q8 invalid CNIC format exact message, Q4 future-date rejection, Q6 show all applicable refusal errors); removed first-failure-only rule; kept all other decisions proposed and status Draft
- v4 (2026-12-15): clarified R19-g and edge cases for all-applicable refusal errors; kept remaining assumptions marked proposed and status Draft
- v5 (2026-12-15): corrected CNIC edge-case wording, clarified Q7 is covered by confirmed Q6, removed leftover priority wording, and documented that stock cannot be evaluated without a registered family package; kept remaining assumptions proposed and status Draft
- v2 (2026-12-15): Change 1, Volunteer Name
