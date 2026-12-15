# Spec: Monthly report

- Feature: 04 Report
- Status: Draft
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal

At the end of a month, volunteers and supervisors need one clear report showing how many families received ration, which areas they came from, how much stock was used, and which eligible families missed out. They also need to download the report as a CSV file for records and follow-up. The report must use the recorded successful distributions for the selected month and must never show a full CNIC.

## 2. User stories

- As a supervisor, I want to choose a month and see the total number of families served, so that I know how many families the desk helped that month.
- As a supervisor, I want to see families served in every area, including areas with zero, so that I can compare coverage across all five areas.
- As a supervisor, I want to see the quantity of every stock item used in the month, so that I know how much ration was handed out.
- As a volunteer, I want to see eligible families who did not receive ration in the month, with their name and masked CNIC, so that we can follow up without exposing the full CNIC.
- As a supervisor, I want to download the selected month's report as a CSV file, so that I can keep or share the report without copying numbers by hand.
- As a supervisor, I want a month with no distributions to show a clear zero report, so that I know the report is working and the month really had no handouts.

## 3. Rules

### Exact rules from CLIENT-BRIEF.md

- **R22:** Total families served in the selected month.
- **R23:** Families served in every area, including areas with zero.
- **R24:** Quantity of each of the five stock items used in the selected month.
- **R25:** Eligible families who did not receive ration in that month.
- **R26:** Download the report as CSV.

### Related existing rules (used by this feature, not changed)

- **R4:** The five areas are Naya Nazimabad, Orangi, Korangi, Lyari and Malir. Every area appears in the area-wise report, even when its count is 0.
- **R8:** A family is **eligible** only when income per person is up to Rs 8,000. Review and not-eligible families are not eligible for ration and do not belong in the R25 not-served list.
- **R9:** Never show a full CNIC on any screen, message or download. Show a valid CNIC in the masked form `42101-*******-1`. The not-served list on screen and in the CSV must use only the masked form.
- **R11:** The five stock items are flour (kg), rice (kg), sugar (kg), oil (litres) and daal (kg). Every item appears in the stock-used report, even when its quantity is 0.
- **R13:** A Small package (1 to 4 members) uses flour 10, rice 5, sugar 2, oil 2 and daal 2. A Large package (5 or more members) uses flour 20, rice 10, sugar 4, oil 4 and daal 4.
- **R18, R21:** A successful ration is recorded with its distribution date, package quantities and slip number. Refused attempts are not recorded and never count as a family being served.

### Proposed assumptions pending client approval

These are recommended defaults, not confirmed client answers. The spec remains Draft until the client approves or changes them.

- **Month basis and scope (Q1, Q2):** The selected report month is a calendar month shown as `YYYY-MM`. Only successful distributions whose entered distribution date (`YYYY-MM-DD`) is inside that exact calendar month and year count toward R22, R23 and R24, and count as "received ration" when deciding R25. Distributions from any other month or year are excluded. The report reads only saved successful distribution records; refused attempts are ignored. The month picker defaults to the current local month and can be changed by the volunteer.
- **Calculating R22–R24 figures from successful distributions (Q1, Q2):** For the selected month:
  - **Total families served (R22)** is the number of successful distributions in that month. Under R18 a family can receive ration at most once in the month, so no family is counted twice.
  - **Area-wise families served (R23)** is the number of those successful distributions for families whose registered area is that area.
  - **Stock used (R24)** is, for each of the five items, the sum of the package quantity recorded for every successful distribution in that month. Small distributions add the Small quantities and Large distributions add the Large quantities. Stock used is not the current stock level, not stock added during the month, and not any refused attempt. Every report section uses this same set of successful distributions.
- **R25 eligibility and order (Q3):** R25 uses each family's current stored status (the status based on the family's registered members and income when the report is generated), not a separate historical status snapshot. Because families cannot be edited or deleted in this version, current status is the same as the status at registration. Only families with status **eligible** are included. Review and not-eligible families are excluded. Eligible families are listed once each, in the order they were registered, with their name and masked CNIC.
- **Month with zero distributions (Q4):** The report still displays for any valid selected month. Total families served is 0, every area shows 0, every stock item shows 0 and the not-served list contains every currently eligible family because none received ration in that month. If there are no eligible families, the not-served section shows a clear empty message instead of rows. The CSV download is still available and follows the same zero values. A valid report is never blank, missing rows or treated as an error just because the month has no distributions.
- **CSV structure (Q5):** The CSV is one file for the selected month, named `ration-report-YYYY-MM.csv` (for example `ration-report-2026-12.csv`). It uses UTF-8 text, comma-separated rows, the header `section,label,value,unit,name,masked_cnic`, and standard CSV quoting: any field containing a comma, double quote or line break is wrapped in double quotes, and double quotes inside the field are doubled. Rows appear in this fixed order:
  1. Report month: `report,Month,YYYY-MM,,,`
  2. Total families served: `summary,Total families served,<count>,,,`
  3. Every area in R4 order: `area,<area name>,<count>,,,`
  4. Every stock item in R11 order: `stock_used,<item name>,<quantity>,<unit>,,` using item names Flour, Rice, Sugar, Oil and Daal and units kg, kg, kg, litres and kg.
  5. Every eligible family not served in R25 order: `not_served,,,,"<family name>",<masked CNIC>`. The `name` field is always wrapped in double quotes, and any double quote inside the name is doubled per CSV rules. Other fields are quoted only when CSV rules require it.

  Blank fields stay empty. The CSV never contains a full CNIC, phone number or income. For example, with Ayesha Bibi (Orangi, Small) served on `2026-12-05`, Sara Bibi (Korangi, Large) served on `2026-12-06` and eligible Bilal Ahmed (Lyari) not served in `2026-12`, the proposed CSV rows are:

  **Proposed CSV example (pending Q5 — not a confirmed format):**

  ```csv
  section,label,value,unit,name,masked_cnic
  report,Month,2026-12,,,
  summary,Total families served,2,,,
  area,Naya Nazimabad,0,,,
  area,Orangi,1,,,
  area,Korangi,1,,,
  area,Lyari,0,,,
  area,Malir,0,,,
  stock_used,Flour,30,kg,,
  stock_used,Rice,15,kg,,
  stock_used,Sugar,6,kg,,
  stock_used,Oil,6,litres,,
  stock_used,Daal,6,kg,,
  not_served,,,,"Bilal Ahmed",42101-*******-3
  ```

### Screen requirements

- **S1:** The monthly report screen has a month picker that lets the volunteer choose a calendar month in `YYYY-MM` format. (Proposed, Q1: it defaults to the current local month and is editable.)
- **S2:** The screen shows **Total families served** for the selected month (R22).
- **S3:** The screen shows an area-wise table containing all five areas and the number of families served in each area, including 0 for every area with no families served (R23).
- **S4:** The screen shows a stock-used table containing all five stock items with their units and the quantity used in the selected month, including 0 for every item not used (R24).
- **S5:** The screen shows an **Eligible families not served** list or table containing each eligible family's name and masked CNIC, and never the full CNIC (R25, R9).
- **S6:** The screen has a **Download CSV** button that downloads the report for the currently selected month (R26).
- **S7:** Changing the selected month updates every section and makes the CSV download match the newly selected month. A month with zero distributions still displays every required section and still allows CSV download (Proposed, Q1, Q4).

> Proposed assumptions are not confirmed client answers. The spec remains Draft until the client approves or changes all pending decisions in Section 7.

## 4. Acceptance criteria

> Criteria marked **Proposed** depend on proposed assumptions still awaiting client approval. Unmarked criteria follow R22–R26 and existing rules directly. "Report data" means the displayed total, area counts, stock used and not-served list.

### R22 — Total families served

- **R22-a (Proposed, Q1/Q2):** Given eligible Ayesha Bibi (Orangi, Small) received ration on `2026-12-05` and eligible Sara Bibi (Korangi, Large) received ration on `2026-12-06`, when the report for `2026-12` is viewed, then total families served is 2.
- **R22-b (Proposed, Q1/Q2):** Given Ayesha and Sara each received ration in `2026-12`, and eligible Bilal Ahmed was refused ration twice in `2026-12` because of short stock, when the report for `2026-12` is viewed, then total families served is 2; refused attempts are not counted.
- **R22-c (Proposed, Q2):** Given Bilal Ahmed received ration only on `2026-11-20`, while Ayesha received ration on `2026-12-05` and Sara received ration on `2026-12-06`, when the report for `2026-12` is viewed, then total families served is 2 and the `2026-11` distribution is excluded.
- **R22-d (Proposed, Q2):** Given one family received ration on `2026-12-31` and another family received ration on `2027-01-01`, when the report for `2027-01` is viewed, then total families served is 1 (only the `2027-01` distribution); when the report for `2026-12` is viewed, total families served is 1 (only the `2026-12` distribution).
- **R22-e (Proposed, Q4):** Given no family received ration in `2026-10`, when the report for `2026-10` is viewed, then total families served is 0 and the report is shown normally.
- **R22-f (Proposed, Q1/Q2):** Given Ayesha Bibi received ration on `2026-12-01` and Sara Bibi received ration on `2026-12-31`, when the report for `2026-12` is viewed, then total families served is 2; when the report for `2026-11` or `2027-01` is viewed, total families served is 0 (calendar-month boundaries).

### R23 — Families served in every area

- **R23-a (Proposed, Q1/Q2):** Given Ayesha Bibi (Orangi) received ration on `2026-12-05` and Sara Bibi (Korangi) received ration on `2026-12-06`, when the report for `2026-12` is viewed, then the area-wise table shows all five areas: Naya Nazimabad 0, Orangi 1, Korangi 1, Lyari 0 and Malir 0.
- **R23-b (Proposed, Q1/Q2):** Given two eligible families from Orangi and one eligible family from Malir received ration in `2026-12`, when the report for `2026-12` is viewed, then the area-wise table shows Naya Nazimabad 0, Orangi 2, Korangi 0, Lyari 0 and Malir 1.
- **R23-c (Proposed, Q2):** Given the only distribution in Lyari was on `2026-11-20` and a distribution in Orangi was on `2026-12-05`, when the report for `2026-12` is viewed, then the area-wise table shows Naya Nazimabad 0, Orangi 1, Korangi 0, Lyari 0 and Malir 0; the previous month's Lyari distribution is excluded.
- **R23-d (Proposed, Q4):** Given no family received ration in the selected month, when the report is viewed, then the area-wise table still appears with all five area names, each showing 0.

### R24 — Stock used in the selected month

- **R24-a (Proposed, Q1/Q2):** Given Ayesha Bibi received the Small package on `2026-12-05` and Sara Bibi received the Large package on `2026-12-06`, when the report for `2026-12` is viewed, then the stock-used table shows flour 30 kg, rice 15 kg, sugar 6 kg, oil 6 litres and daal 6 kg.
- **R24-b (Proposed, Q1/Q2):** Given Ayesha Bibi received the Small package on `2026-12-05`, and stock was later added to the desk during December, when the report for `2026-12` is viewed, then stock used is flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres and daal 2 kg; later stock additions are not counted as stock used.
- **R24-c (Proposed, Q2):** Given Bilal Ahmed received the Small package on `2026-11-20`, and Ayesha Bibi also received the Small package on `2026-12-05`, when the report for `2026-12` is viewed, then stock used is flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres and daal 2 kg; the `2026-11` handout is excluded.
- **R24-d (Proposed, Q4):** Given no family received ration in the selected month, when the report is viewed, then the stock-used table still appears with all five items and shows flour 0 kg, rice 0 kg, sugar 0 kg, oil 0 litres and daal 0 kg.
- **R24-e (Proposed, Q2):** Given Ayesha Bibi received the Small package on `2026-12-31` and Sara Bibi received the Large package on `2027-01-01`, when the report for `2027-01` is viewed, then stock used is flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres and daal 4 kg; when the report for `2026-12` is viewed, stock used is flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres and daal 2 kg.

### R25 — Eligible families not served

- **R25-a (Proposed, Q1/Q2):** Given eligible Bilal Ahmed (CNIC `42101-3333333-3`) did not receive ration in `2026-12`, when the report for `2026-12` is viewed, then he appears in the eligible families not served list with the name `Bilal Ahmed` and masked CNIC `42101-*******-3`.
- **R25-b (Proposed, Q1/Q2):** Given eligible Ayesha Bibi and Sara Bibi each received ration in `2026-12`, when the report for `2026-12` is viewed, then neither Ayesha nor Sara appears in the eligible families not served list.
- **R25-c (Proposed, Q3):** Given registered review family Nadia Bibi (1 member, income Rs 10,000) and registered not-eligible family Sana Bibi (1 member, income Rs 13,000) received no ration in `2026-12`, when the report for `2026-12` is viewed, then neither Nadia nor Sana appears in the eligible families not served list.
- **R25-d (Proposed, Q1/Q2):** Given eligible Bilal Ahmed received ration only on `2026-11-20` and received no ration in `2026-12`, when the report for `2026-12` is viewed, then Bilal appears in the eligible families not served list; when the report for `2026-11` is viewed, Bilal does not appear because he received ration in `2026-11`.
- **R25-e (Proposed, Q3/Q4):** Given eligible Ayesha, Sara and Bilal all received no ration in `2026-10`, when the report for `2026-10` is viewed, then all three appear in the eligible families not served list. If the desk has no eligible families, the list has no rows and shows a clear empty message instead of an error.
- **R25-f (Proposed, Q3):** Given eligible Bilal Ahmed was registered before eligible Farah Bibi and neither received ration in the selected month, when the report is viewed, then the not-served list shows Bilal before Farah.
- **R25-g (R9):** Given the report shows one or more families not served, then the not-served list shows each CNIC only in masked form (for example `42101-*******-3`), and no full CNIC of any served or not-served family appears anywhere on the report screen.
- **R25-h (Proposed, Q1/Q2/Q3):** Given eligible Bilal Ahmed received ration on `2026-12-31` and received no ration in `2027-01`, when the report for `2027-01` is viewed, then Bilal appears in the eligible families not served list; when the report for `2026-12` is viewed, Bilal does not appear because he received ration in `2026-12` (year boundary).

### R26 — Download CSV

- **R26-a (Proposed, Q1/Q5):** Given the report for `2026-12` is shown, when the volunteer selects **Download CSV**, then a CSV file named `ration-report-2026-12.csv` is downloaded containing the report for `2026-12`.
- **R26-b (Proposed, Q5):** Given Ayesha Bibi (Orangi, Small) and Sara Bibi (Korangi, Large) received ration in `2026-12`, and eligible Bilal Ahmed (Lyari) is the only eligible family not served in `2026-12`, when the `2026-12` CSV is downloaded, then its rows, in order, are: header `section,label,value,unit,name,masked_cnic`; `report,Month,2026-12,,,`; `summary,Total families served,2,,,`; `area,Naya Nazimabad,0,,,`; `area,Orangi,1,,,`; `area,Korangi,1,,,`; `area,Lyari,0,,,`; `area,Malir,0,,,`; `stock_used,Flour,30,kg,,`; `stock_used,Rice,15,kg,,`; `stock_used,Sugar,6,kg,,`; `stock_used,Oil,6,litres,,`; `stock_used,Daal,6,kg,,`; `not_served,,,,"Bilal Ahmed",42101-*******-3`.
- **R26-c (R9, Proposed, Q5):** Given the CSV is downloaded for any month, then each not-served row contains the family's name and masked CNIC in the `name` and `masked_cnic` columns, and the CSV contains no full CNIC, phone number or income for any family, served or not served.
- **R26-d (Proposed, Q4/Q5):** Given no family received ration in the selected month and eligible Bilal Ahmed was not served, when the CSV is downloaded, then the file contains the month row, total 0, all five area rows with 0, all five stock item rows with 0 and the correct unit, and a not-served row for Bilal with masked CNIC `42101-*******-3`; the download is not blocked or empty.
- **R26-e (Proposed, Q1/Q2/Q5):** Given a CSV was downloaded for `2026-12` and the volunteer then changes the month to `2026-11` and downloads again, then the new file is named `ration-report-2026-11.csv` and contains only `2026-11` data; `2026-12` distributions are excluded from the new file.
- **R26-f (Proposed, Q5):** Given an eligible not-served family's registered name is `Ayesha "Bibi", Jr`, when the CSV is downloaded, then the name field is correctly CSV-quoted as `"Ayesha ""Bibi"", Jr"` so the name reads back exactly as registered, and its masked CNIC is unchanged.

### S1–S7 — Screen requirements

- **S1-a (Proposed, Q1):** Given the monthly report screen is opened on a fresh load when today's local date is `2026-12-15`, then a month picker is shown, prefilled with `2026-12`, and the volunteer can change it to another month such as `2026-11`.
- **S2-a:** Given the report is shown for a month with 2 families served, then the screen displays `Total families served` with the value 2.
- **S3-a:** Given any valid selected month, then the screen contains an area-wise table with rows for Naya Nazimabad, Orangi, Korangi, Lyari and Malir, including rows with value 0.
- **S4-a:** Given any valid selected month, then the screen contains a stock-used table with rows for flour (kg), rice (kg), sugar (kg), oil (litres) and daal (kg), including rows with value 0.
- **S5-a:** Given eligible Bilal Ahmed did not receive ration in the selected month, then the screen shows `Bilal Ahmed` and `42101-*******-3` in the eligible families not served section, and does not show `42101-3333333-3`.
- **S6-a:** Given any valid selected month, then the screen shows a `Download CSV` button.
- **S7-a (Proposed, Q1/Q4):** Given the report currently shows `2026-12`, when the volunteer changes the month picker to `2026-10` (a month with no distributions), then total families served, every area row and every stock-used row update to 0, the not-served section lists all currently eligible families (or a clear empty message if there are none), and the CSV download produces the zero report for `2026-10`.

## 5. Edge cases

- Only successful distributions count. A refused request in the selected month changes no total, area count, stock-used quantity or slip number and does not remove an eligible family from the not-served list.
- A distribution on the first or last day of the selected month counts in that month. A distribution on the last day of the previous month or the first day of the next month does not count in the selected month.
- December and January of the next year are different report months, even though they are consecutive months.
- The same month number in different years (for example `2026-12` and `2027-12`) is a different report month.
- Every report section uses the same set of successful distributions for the selected month, so the area counts add up to total families served, and stock used matches the package quantities in that set.
- A family with a distribution in another month but none in the selected month appears in the selected month's not-served list if it is currently eligible.
- A family with a successful distribution in the selected month is never in that month's not-served list.
- Review and not-eligible families never appear in the not-served list, whether or not they received ration in another month.
- Stock added during the month is not stock used; stock used comes only from the package quantities of successful distributions in the selected month.
- Mixed Small and Large distributions add together item by item. Every one of the five stock items appears, even when its used quantity is 0.
- Every one of the five areas appears, even when families were served only in one area.
- A month with no distributions still shows a complete report: total 0, five area rows with 0, five stock-used rows with 0 and all currently eligible families in the not-served list. If the desk has no eligible families, the not-served section is empty with a clear message, and the CSV still downloads with the zero rows.
- The report is read-only: viewing it, changing the month or downloading the CSV changes no family, stock, ration record or slip number.
- A full CNIC never appears on the report screen, in the not-served list or in the downloaded CSV; only the masked form appears.
- A family name containing a comma, double quote or line break is displayed as stored on screen and is correctly quoted in the CSV so the CSV stays readable.
- CSV values are numbers without extra labels in the `value` column; units appear only in the `unit` column and item names only in the `label` column.

## 6. Not included

- Selecting a custom date range or comparing multiple months side by side
- Printing the report
- Downloading the report as PDF, Excel or any format other than CSV
- Editing, deleting or correcting a family, distribution, stock entry or slip
- Changing a family's status or recording a historical status for a past month
- Showing full CNICs, phone numbers or incomes in the report or CSV
- SMS or WhatsApp messages
- Charts or graphs

## 7. Questions for Client

> No client answers have been received for Feature 4 yet. Every default below is a **proposed assumption pending client approval**, not a confirmed client decision. The spec remains Draft until these are answered or approved.

| ID | Question | Proposed default (pending client approval) | Status |
|---|---|---|---|
| Q1 | Does the report month use the entered distribution date, or today's date? How does the volunteer choose the month? | The report month is the calendar month (`YYYY-MM`) of each ration's **entered distribution date**, not today's date. The volunteer chooses the month with a month picker, proposed to default to the current local month and be editable. | **Proposed — pending client approval** |
| Q2 | Confirm that distributions from other months and years must not count toward the selected month's totals, area counts, stock used or not-served eligibility. | Only successful distributions whose entered date is inside the selected calendar month and year count. Previous and next months, and the same month in another year, are excluded from R22–R25. A family served only in another month can still appear in the selected month's not-served list if currently eligible. | **Proposed — pending client approval** |
| Q3 | For R25, should eligibility use the family's current status or its status at the time of the report? Which families are included, and in what order? | Use the family's **current stored status** when the report is generated (only `eligible` families; review and not-eligible excluded). Because families cannot be edited or deleted in this version, this equals their registered status. List each eligible not-served family once, with name and masked CNIC, in registration order. | **Proposed — pending client approval** |
| Q4 | What should the report show when the selected month has zero distributions? | Show the complete report with total 0, all five areas at 0, all five stock items at 0, and all currently eligible families in the not-served list. If there are no eligible families, show a clear empty message for that list. The CSV download still works and contains the zero rows. | **Proposed — pending client approval** |
| Q5 | What exact CSV structure, columns, row order, filename and quoting rules should the download use? | One file per selected month named `ration-report-YYYY-MM.csv`; header `section,label,value,unit,name,masked_cnic`; rows in the order: report month, total families served, all five areas, all five stock items with units, then all eligible not-served families with name and masked CNIC. Use UTF-8 and standard CSV quoting for commas, double quotes and line breaks, with the not-served `name` field always double-quoted; no full CNIC, phone or income. See the proposed example in Section 3. | **Proposed — pending client approval** |

## 8. Change log

- v1 (2026-12-15): initial draft; added exact rules R22–R26, related existing rules, proposed defaults for Q1–Q5, screen requirements, draft acceptance criteria and edge cases; status Draft
- v2 (2026-12-15): reviewed against client rules; explicitly defined calculation of R22–R24 figures from successful distributions, added calendar-month and year boundary criteria for totals, stock used and not-served, clarified the always-quoted not-served name field in the proposed CSV structure, and kept Q1–Q5 proposed, pending client approval, with status Draft
