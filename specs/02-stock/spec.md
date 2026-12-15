# Spec: Stock

- Feature: 02 Stock
- Status: Checked
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
Volunteers need one simple place to see what ration stock is at the desk and to add stock when it arrives. Stock starts empty, only valid additions change it, and a warning helps the desk notice an item before it runs out.

## 2. User stories
- As a volunteer, I want to see the current stock of all five items with their units, so that I know what is available at the desk.
- As a volunteer, I want to add stock when it arrives, so that the stock table shows the new amount.
- As a volunteer, I want wrong quantities or unknown items refused with a clear message, so that stock numbers stay correct.
- As a volunteer, I want a warning when an item is running low, so that we can arrange more before it runs out.
- As a volunteer, I want to know what package a family size receives, so that every family gets the correct ration.

## 3. Rules
- **R11:** The desk keeps exactly five stock items with these units: flour (kg), rice (kg), sugar (kg), oil (litres) and daal (kg). Every item starts at 0.
- **R12:** A volunteer can add stock for one of the five items. The quantity must be a whole number above 0. The added amount is added to the item's current stock. An item not in the five-item list is refused. If the item or quantity is invalid, nothing is saved and every stock value stays the same.
- **R13:** Each family gets a package based on its size:
  - Small, 1 to 4 members: flour 10 kg, rice 5 kg, sugar 2 kg, oil 2 litres, daal 2 kg.
  - Large, 5 or more members: flour 20 kg, rice 10 kg, sugar 4 kg, oil 4 litres, daal 4 kg.
- **R14:** The low-stock threshold is 10 for every stock item. The app shows a low-stock warning when an item's stock is 10 or less. Stock at 0 must always show a warning, and stock above 10 must not show a warning. The stock table and the warning list must show the same low-stock items.
- **R15:** Stock can never go below 0. The desk starts at 0 for every item, and a refused addition leaves every stock value unchanged.

## 4. Acceptance criteria
- **R11-a:** Given a new desk, when stock is viewed, then flour, rice, sugar, oil and daal are all present and each is 0.
- **R11-b:** Given the stock table, when it is shown, then flour, rice, sugar and daal are shown in kg and oil is shown in litres.
- **R12-a:** Given flour stock is 0, when 1 kg of flour is added, then flour stock becomes 1 and the other four items stay at 0 (minimum valid quantity).
- **R12-b:** Given flour stock is 5, when 10 kg of flour is added, then flour stock becomes 15 (added to existing stock).
- **R12-c:** Given rice stock is 0, when 0 kg of rice is added, then it is refused with a clear message, nothing is saved, and all five stock values stay the same.
- **R12-d:** Given rice stock is 0, when -5 kg of rice is added, then it is refused with a clear message, nothing is saved, and all five stock values stay the same.
- **R12-e:** Given rice stock is 0, when 2.5 kg of rice is added, then it is refused with a clear message, nothing is saved, and all five stock values stay the same.
- **R12-f:** Given all stock is 0, when an unknown item "wheat" is added with quantity 5, then it is refused with a clear message, nothing is saved, and all five stock values remain 0.
- **R12-g:** Given the stock page is open, then an add-stock form (item and quantity) and the stock table are shown.
- **R13-a:** Given a family size of 1 member, when its package is shown, then it is Small: flour 10, rice 5, sugar 2, oil 2, daal 2.
- **R13-b:** Given a family size of 4 members, when its package is shown, then it is Small: flour 10, rice 5, sugar 2, oil 2, daal 2 (at the Small upper limit).
- **R13-c:** Given a family size of 5 members, when its package is shown, then it is Large: flour 20, rice 10, sugar 4, oil 4, daal 4 (at the Large lower limit).
- **R14-a:** Given an item's stock is exactly 10, when stock is viewed, then a low-stock warning is shown for that item (exactly at the threshold).
- **R14-b:** Given an item's stock is 11, when stock is viewed, then no low-stock warning is shown for that item (just above the threshold).
- **R14-c:** Given an item's stock is 9, when stock is viewed, then a low-stock warning is shown for that item (just below the threshold).
- **R14-d:** Given an item's stock is 0, when stock is viewed, then a low-stock warning is shown for that item.
- **R14-e:** Given all five items have stock above 10, when stock is viewed, then no low-stock warning is shown for any item.
- **R14-f:** Given flour stock is 10 and rice stock is 11, when stock is viewed, then the stock table and the warning list both show flour as low and both do not show rice as low.
- **R15-a:** Given a new desk, when stock is viewed, then no item has a value below 0.
- **R15-b:** Given any refused stock addition, when stock is checked afterwards, then every one of the five stock values is exactly the same as before the attempt and none is below 0.

## 5. Edge cases
- Quantity 1 is valid; quantity 0, negative numbers and fractions such as 2.5 are refused.
- An item name that is not one of the five listed items is refused.
- A refused addition must not change any of the five stock values.
- A valid addition adds to the existing stock value; it does not replace it.
- Family size 4 uses the Small package; family size 5 uses the Large package.
- Stock exactly at the low-stock threshold of 10 shows a warning; stock at 11 does not.
- Stock at 0 is the starting state for every item, cannot go lower, and must always show a low-stock warning.

## 6. Not included
- Distributing ration to families (Feature 3)
- Monthly report (Feature 4)
- Deleting or editing families
- SMS or WhatsApp messages
- Printing

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| What is the low-stock threshold? Is it the same for all five items or different per item? | 10 for every stock item. |
| Does the warning show when stock is equal to the threshold, or only below it? Does 0 always warn? | Show the warning when stock is 10 or less. Stock at 0 must always show a warning. Stock above 10 must not show a warning. |
| Are the R13 package quantities complete? | Yes, the table gives all five quantities for Small and Large. |

## 8. Change log
- v1 (2026-12-15): first draft; low-stock threshold awaiting client answer
- v2 (2026-12-15): R14 threshold set to 10 for all items, warning at 10 or below, added R14-d to R14-f, status changed to Checked
