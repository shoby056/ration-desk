# Spec: Register families

- Feature: 01 Families
- Status: Checked
<!-- Draft = being written. Checked = you checked it against the brief. Done = merged. -->

> A spec says WHAT and WHY. Do not write code, file names or libraries here.

## 1. Goal
The desk keeps families in a paper register, so the same family can be added twice and the supervisor has no clean list to check. Volunteers need one place to register a family and see at once whether it is eligible, needs review, or is not eligible.

## 2. User stories
- As a volunteer, I want to register a family with its details, so that we know who needs ration.
- As a volunteer, I want wrong details refused at once with clear messages, so that nothing wrong is saved.
- As a supervisor, I want families sorted into eligible, review and not eligible by income per person, so that I only check the unclear cases.
- As a volunteer, I want the CNIC hidden on screen, so that a family's personal number is not on show.

## 3. Rules
- R1: A family must have a name for its head. Trim spaces from the start and end, then refuse empty or whitespace-only names. One-letter names and names with digits, punctuation or double spaces are allowed.
- R2: The CNIC must have dashes in exactly this shape: 5 digits, dash, 7 digits, dash, 1 digit. A CNIC without dashes, with a wrong digit count, or with any extra space or character is refused. The CNIC is not trimmed.
- R3: The phone must be exactly 11 digits and start with `03`. Spaces, dashes and letters are refused. The phone is not trimmed.
- R4: The area must match one of the five approved names exactly: capitals and spelling must be right. The area is not trimmed.
- R5: Members must be a whole number from 1 to 20, inclusive.
- R6: Income must be a whole number of rupees, at least 0. There is no maximum.
- R7: The same CNIC cannot be registered twice. Compare the exact, validated CNIC text. The duplicate check runs only after the CNIC format is valid.
- R8: Divide income by members and compare the exact value with no rounding: up to Rs 8,000 eligible; above Rs 8,000 up to Rs 12,000 review; above Rs 12,000 not eligible.
- R9: Never show a full CNIC in lists, error messages or any other screen output. Show a valid CNIC as `42101-*******-1`. The CNIC input box may show the number while the volunteer is typing. Never echo an invalid CNIC back to the user.
- R10: Check every field. Show exactly one error message per invalid field, one message per line in the single error text. The order of the messages does not matter. Save nothing if any error exists.

## 4. Acceptance criteria
- R1-a: Given name "Ayesha Bibi" and all other details valid, when registered, then the family is saved.
- R1-b: Given name "" and all other details valid, when registered, then refused with a name error, nothing is saved, and the family count stays the same.
- R1-c: Given name "   " (three spaces), when registered, then refused with a name error, nothing is saved, and the family count stays the same.
- R1-d: Given name "  Ayesha Bibi  ", when registered, then saved and the stored name is "Ayesha Bibi".
- R1-e: Given name "A", when registered, then saved (one-letter names allowed).
- R1-f: Given name "Ayesha 2/B" (digits and punctuation), when registered, then saved.
- R1-g: Given name "Ayesha  Bibi" (two spaces inside), when registered, then saved exactly as typed.
- R2-a: Given CNIC `42101-1234567-1`, when registered, then accepted.
- R2-b: Given CNIC `4210112345671` (no dashes), when registered, then refused with a CNIC error, nothing is saved, and the family count stays the same.
- R2-c: Given CNIC `4210-1234567-1` (4 digits first), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-d: Given CNIC `42101-123456-1` (6 digits middle), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-e: Given CNIC `42101-1234567-12` (2 digits last), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-f: Given CNIC `42101-1234567-A` (letter at the end), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-g: Given CNIC ` 42101-1234567-1` (leading space), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-h: Given CNIC `42101-1234567-1 ` (trailing space), when registered, then refused, nothing is saved, and the family count stays the same.
- R2-i: Given CNIC `4210112345671`, when registered, then refused with an error that says "Invalid CNIC format." and does not contain `4210112345671`, nothing is saved, and the family count stays the same.
- R3-a: Given phone `03001234567`, when registered, then accepted.
- R3-b: Given phone `0300123456` (10 digits), when registered, then refused with a phone error, nothing is saved, and the family count stays the same.
- R3-c: Given phone `030012345678` (12 digits), when registered, then refused, nothing is saved, and the family count stays the same.
- R3-d: Given phone `04001234567`, when registered, then refused, nothing is saved, and the family count stays the same.
- R3-e: Given phone `0300-1234567`, when registered, then refused, nothing is saved, and the family count stays the same.
- R3-f: Given phone `0300 1234567`, when registered, then refused, nothing is saved, and the family count stays the same.
- R3-g: Given phone `0300123456a`, when registered, then refused, nothing is saved, and the family count stays the same.
- R4-a: Given area "Orangi", when registered, then accepted.
- R4-b: Given area "orangi", when registered, then refused with an area error, nothing is saved, and the family count stays the same.
- R4-c: Given area "ORANGI", when registered, then refused, nothing is saved, and the family count stays the same.
- R4-d: Given area "Saddar", when registered, then refused, nothing is saved, and the family count stays the same.
- R4-e: Given area "Naya Nazimabad", when registered, then accepted.
- R4-f: Given area " Orangi" (leading space), when registered, then refused, nothing is saved, and the family count stays the same.
- R4-g: Given area "Korangi", when registered, then accepted.
- R4-h: Given area "Lyari", when registered, then accepted.
- R4-i: Given area "Malir", when registered, then accepted.
- R5-a: Given 1 member, when registered, then accepted (at the bottom limit).
- R5-b: Given 20 members, when registered, then accepted (at the top limit).
- R5-c: Given 0 members, when registered, then refused, nothing is saved, and the family count stays the same (just below).
- R5-d: Given 21 members, when registered, then refused, nothing is saved, and the family count stays the same (just above).
- R5-e: Given 2.5 members, when registered, then refused, nothing is saved, and the family count stays the same (not a whole number).
- R6-a: Given income Rs 0 with 1 member, when registered, then accepted as eligible (at the bottom limit).
- R6-b: Given income Rs -1, when registered, then refused with an income error, nothing is saved, and the family count stays the same (just below).
- R6-c: Given income Rs 1500.5, when registered, then refused, nothing is saved, and the family count stays the same (not whole rupees).
- R6-d: Given income Rs 1500, when registered, then accepted.
- R6-e: Given 1 member and income Rs 10,000,000, when registered, then accepted as not eligible by R8 (no maximum).
- R6-f: Given 20 members and income Rs 0, when registered, then accepted as eligible (Rs 0 per person).
- R7-a: Given `42101-1234567-1` is already saved, when the same CNIC is registered again, then refused, nothing is saved, and the family count stays the same (exactly 1 family exists).
- R7-b: Given `42101-1234567-1` is saved, when `42101-1234567-2` is registered, then accepted.
- R7-c: Given `42101-1234567-1` is saved, when it is registered again with a different name and phone, then refused, nothing is saved, the first record is unchanged, and the family count stays the same.
- R7-d: Given `42101-1234567-1` is saved, when it is re-entered as `4210112345671`, then the only error is the CNIC format error from R2, not a duplicate error, nothing is saved, and the family count stays the same.
- R8-a: Given 1 member and Rs 8,000, when registered, then eligible (at the limit).
- R8-b: Given 1 member and Rs 7,999, when registered, then eligible (just below).
- R8-c: Given 1 member and Rs 8,001, when registered, then review (just above).
- R8-d: Given 1 member and Rs 12,000, when registered, then review (at the limit).
- R8-e: Given 1 member and Rs 11,999, when registered, then review (just below).
- R8-f: Given 1 member and Rs 12,001, when registered, then not eligible (just above).
- R8-g: Given 2 members and Rs 16,001 (Rs 8,000.50 each), when registered, then review (the fraction is kept, not rounded down).
- R8-h: Given 2 members and Rs 24,001 (Rs 12,000.50 each), when registered, then not eligible.
- R8-i: Given 20 members and Rs 160,000 (Rs 8,000 each), when registered, then eligible.
- R8-j: Given 20 members and Rs 160,001 (Rs 8,000.05 each), when registered, then review.
- R9-a: Given the saved CNIC `42101-1234567-1`, when the family is shown, then it reads `42101-*******-1`.
- R9-b: Given families `42101-1234567-1` and `42101-1234567-2`, when both are shown, then they read `42101-*******-1` and `42101-*******-2`.
- R9-c: Given 3 saved families, when the list is shown, then no full CNIC appears anywhere on the screen.
- R9-d: Given `42101-1234567-1` is already saved, when it is registered again, then the duplicate error mentions `42101-*******-1` and not `42101-1234567-1`.
- R9-e: Given the volunteer is typing `42101-1234567-1` into the CNIC input, when the field is shown, then the typed number is visible in the input box only, and no other part of the screen shows it.
- R10-a: Given all details valid except phone `12345`, when registered, then refused, the error mentions the phone, nothing is saved, and the family count is unchanged.
- R10-b: Given area "Saddar" and 21 members, when registered, then refused, the error mentions the area on one line and the members on another line, nothing is saved, and the family count stays the same.
- R10-c: Given empty name, CNIC `4210112345671`, phone `12345`, area "Saddar", 0 members and income Rs -1, when registered, then refused, the error has six lines, one per field, nothing is saved, and the family count stays the same.
- R10-d: Given a refused attempt, when the same family is then registered with corrected details, then it is saved once and the count rises by 1.
- R10-e: Given `42101-1234567-1` is saved, when it is registered again with phone `12345`, then refused, the error has a duplicate-CNIC line (masked) and a phone line, nothing is saved, and the family count stays the same.

## 5. Edge cases
- Trimming applies to the name only. CNIC, phone and area are compared exactly as typed.
- An invalid CNIC never echoes the typed value; the message is the generic "Invalid CNIC format."
- The CNIC input box shows the number while the volunteer types; lists, messages and other screen output never show the full CNIC.
- A duplicate check only runs when the CNIC format is valid, so a badly formatted CNIC shows only the format error.
- A refused attempt leaves the desk unchanged; a later valid registration works normally.
- Income Rs 0 with 20 members is eligible (Rs 0 per person).
- Spaces inside a name are kept as typed; only outer spaces are trimmed.
- An empty phone, area or name still produces that field's own message, not a crash.
- One error per invalid field: two wrong fields mean two lines, never a repeated line for the same field.

## 6. Not included
- Deleting or editing a family
- SMS or WhatsApp messages
- Printing

## 7. Questions and client answers
| Question | Client's answer |
|---|---|
| Are empty or space-only names refused? Is trimming allowed? | Refuse empty or space-only. Trim the name. One-letter names are fine. |
| Must the CNIC have dashes? | Yes, exact format. No-dash CNICs are refused. |
| Are spaces or dashes allowed in the phone? | No. Exactly 11 digits starting with `03`. |
| Is the area spelling exact, including capitals? | Yes, case-sensitive, exact spelling. |
| Is income per person rounded? | No. Compare the exact value. |
| One error or all errors? | Show all errors, one per line in the single error text. |
| Must error wording be exact? | No. Tests check that the message mentions the field. |
| Is the CNIC, phone or area trimmed? | No. Only the name is trimmed. |
| How is a duplicate shown, given R9? | Masked, like `42101-*******-1`. Never the full number. |
| Is there a maximum income? | No. Any whole number of rupees from 0 up. |
| Any limits on name content? | No. Only empty and space-only names are refused. |
| What shows for an invalid CNIC? | A generic "Invalid CNIC format." Never the typed value. |
| May the CNIC input show the number while typing? | Yes, in the input box only. Never in lists, messages or other output. |
| Does the order of error messages matter? | No. Every invalid field must have exactly one message. |
| Does a duplicate error apply to a badly formatted CNIC? | No. The duplicate check runs only after the CNIC format is valid. |

## 8. Change log
- v1 (2026-12-15): first version
- v2 (2026-12-15): added Korangi, Lyari and Malir criteria, added the no-change check to every refusal, fixed R6-e, added R6-f, status changed to Checked
