/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** R11: units for each stock item. */
export const ITEM_UNITS: Record<Item, string> = {
  flour: "kg",
  rice: "kg",
  sugar: "kg",
  oil: "litres",
  daal: "kg",
};

/** R14: every item at or below this stock level shows a low-stock warning. */
export const LOW_STOCK_THRESHOLD = 10;

export type PackageName = "Small" | "Large";
export type RationPackage = { name: PackageName; items: Record<Item, number> };

/** One successful ration handout, kept internally for history and monthly checks. */
export type RationRecord = {
  slip: string;
  cnic: string;
  date: string;
  /** V3, V4: the volunteer name is trimmed before it is stored. */
  volunteerName: string;
  packageName: PackageName;
  items: Record<Item, number>;
};

/** R13: the ration package for Small (1-4 members) and Large (5 or more members) families. */
export const PACKAGES: Record<"small" | "large", RationPackage> = {
  small: {
    name: "Small",
    items: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 },
  },
  large: {
    name: "Large",
    items: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 },
  },
};

/** R13: choose Small for 1-4 members and Large for 5 or more. */
export function getPackage(members: number): RationPackage {
  const chosen = members >= 5 ? PACKAGES.large : PACKAGES.small;
  return { name: chosen.name, items: { ...chosen.items } };
}

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string, volunteerName: string): Result<{ slip: string; volunteerName: string; package: Record<Item, number> }>; // date like "2026-12-14"; V2–V5: volunteerName is trimmed before validation, saved and returned
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  // R9: only the first 5 digits and the last 1 digit stay visible.
  if (!/^\d{5}-\d{7}-\d$/.test(cnic)) {
    // R9: never echo an invalid CNIC back, so hide the whole value.
    return "*".repeat(cnic.length);
  }

  return `${cnic.slice(0, 5)}-*******-${cnic.slice(-1)}`;
}

/** R1: only outer spaces are trimmed from the name. */
function trimName(name: string): string {
  return name.trim();
}

/** R1: the name is refused when it is empty or spaces only. */
function checkName(name: string): string | null {
  if (trimName(name) === "") {
    return "Enter the name of the head of the family.";
  }
  return null;
}

/** R2: exact 5-7-1 digit shape with dashes. The CNIC is never trimmed. */
function checkCnic(cnic: string): string | null {
  // R2, R9: generic message, so an invalid CNIC is never echoed back.
  if (!/^\d{5}-\d{7}-\d$/.test(cnic)) {
    return "Invalid CNIC format.";
  }
  return null;
}

/** R3: exactly 11 digits starting with 03. The phone is never trimmed. */
function checkPhone(phone: string): string | null {
  if (!/^03\d{9}$/.test(phone)) {
    return "Enter a phone number of 11 digits that starts with 03.";
  }
  return null;
}

/** R4: one of the five approved areas, matched exactly. The area is never trimmed. */
function checkArea(area: string): string | null {
  if (!(AREAS as readonly string[]).includes(area)) {
    return "Choose an area from the list: Naya Nazimabad, Orangi, Korangi, Lyari or Malir.";
  }
  return null;
}

/** R5: a whole number of members from 1 to 20, inclusive. */
function checkMembers(members: number): string | null {
  if (!Number.isInteger(members) || members < 1 || members > 20) {
    return "Enter the number of family members as a whole number from 1 to 20.";
  }
  return null;
}

/** R6: whole rupees, 0 or more. There is no maximum. */
function checkIncome(income: number): string | null {
  if (!Number.isInteger(income) || income < 0) {
    return "Enter the monthly income in whole rupees, 0 or more.";
  }
  return null;
}

/** R11, R12: the item must be one of the five listed items, matched exactly. */
function checkStockItem(item: string): string | null {
  if (!(ITEMS as readonly string[]).includes(item)) {
    return "Choose a stock item from the list: flour, rice, sugar, oil or daal.";
  }
  return null;
}

/** R12: the quantity must be a whole number above 0. */
function checkStockQuantity(quantity: number): string | null {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return "Enter the quantity as a whole number above 0.";
  }
  return null;
}

/** R8: compare income per person with no rounding. */
function getStatus(income: number, members: number): Status {
  const perPerson = income / members;
  if (perPerson <= 8000) return "eligible"; // R8: up to Rs 8,000
  if (perPerson <= 12000) return "review"; // R8: above Rs 8,000 up to Rs 12,000
  return "not_eligible"; // R8: above Rs 12,000
}

/** R18 (proposed Q3): a distribution date must be an exact real calendar date in YYYY-MM-DD form. */
function checkDateFormat(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return "Enter the distribution date as YYYY-MM-DD.";
  }
  const [year, month, day] = date.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12) {
    return "Enter a real calendar date as YYYY-MM-DD.";
  }
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < 1 || day > days[month - 1]) {
    return "Enter a real calendar date as YYYY-MM-DD.";
  }
  return null;
}

/** Today's local date in YYYY-MM-DD form, used to reject future dates. */
function todayLocalDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** R18 (confirmed Q4): ration must not be distributed for a future date. */
function checkFutureDate(date: string): string | null {
  if (date > todayLocalDate()) {
    return "Distribution date cannot be in the future.";
  }
  return null;
}

/** R16: only eligible families get ration. */
function checkEligibility(family: Family): string | null {
  if (family.status === "review") {
    return "This family needs supervisor review before ration can be given.";
  }
  if (family.status === "not_eligible") {
    return "This family is not eligible for ration.";
  }
  return null;
}

/** R18: a family gets ration only once in the same calendar month. */
function checkMonthlyLimit(
  rations: RationRecord[],
  cnic: string,
  date: string,
): string | null {
  const month = date.slice(0, 7);
  const alreadyReceived = rations.some(
    (ration) =>
      ration.cnic === cnic &&
      typeof ration.date === "string" &&
      ration.date.slice(0, 7) === month,
  );
  if (alreadyReceived) {
    return "This family has already received ration this month.";
  }
  return null;
}

/** R19: every item in the package must be available before anything is given. */
function checkStockForPackage(
  stock: Record<Item, number>,
  items: Record<Item, number>,
): string | null {
  const shortItems = ITEMS.filter((item) => stock[item] < items[item]);
  if (shortItems.length === 0) return null;
  const details = shortItems
    .map((item) => `${item} (need ${items[item]}, have ${stock[item]})`)
    .join("; ");
  return `Not enough stock to give the full package. Short items: ${details}.`;
}

/** R20, R15: deduct the whole package; stock never goes below 0. */
function deductStock(
  stock: Record<Item, number>,
  items: Record<Item, number>,
): void {
  for (const item of ITEMS) {
    stock[item] = Math.max(0, stock[item] - items[item]);
  }
}

/** R21: every successful ration gets the next slip number for this desk. */
function makeSlip(nextSlip: number): string {
  return String(nextSlip);
}

/** V2, V3: trim leading and trailing whitespace from the volunteer name before validation. */
function trimVolunteerName(volunteerName: string): string {
  return typeof volunteerName === "string" ? volunteerName.trim() : "";
}

/** V2: the volunteer name is required once whitespace is trimmed. */
function checkVolunteerName(volunteerName: string): string | null {
  if (volunteerName === "") {
    return "Volunteer name is required.";
  }
  return null;
}

type DeskState = {
  families: Family[];
  stock: Record<Item, number>;
  rations: RationRecord[];
  nextSlip: number;
};

function emptyStock(): Record<Item, number> {
  return { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
}

function emptyState(): DeskState {
  return { families: [], stock: emptyStock(), rations: [], nextSlip: 1 };
}

/** Reads saved data without throwing when it is missing or the wrong shape. */
function readState(saved: DeskData): DeskState {
  const empty = emptyState();
  if (!saved || typeof saved !== "object") return empty;

  const data = saved as Partial<DeskState>;
  // R15: restore only whole, non-negative stock values; anything else starts at 0.
  const stock = empty.stock;
  const savedStock =
    data.stock && typeof data.stock === "object"
      ? (data.stock as Partial<Record<Item, unknown>>)
      : {};
  for (const item of ITEMS) {
    const value = savedStock[item];
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) {
      stock[item] = value;
    }
  }

  const savedRations = Array.isArray(data.rations)
    ? (data.rations as RationRecord[])
    : [];
  const rations = savedRations.map((record) => ({
    ...record,
    items: { ...emptyStock(), ...(record.items ?? {}) },
  }));

  return {
    families: Array.isArray(data.families) ? data.families : [],
    stock,
    rations,
    // R21 (documented Q15-Q17): slip numbering starts at 1 and persists across reloads.
    nextSlip:
      typeof data.nextSlip === "number" &&
      Number.isInteger(data.nextSlip) &&
      data.nextSlip >= 1
        ? data.nextSlip
        : 1,
  };
}

/** Q1 (proposed): a report month must be an exact YYYY-MM calendar month. */
export function isValidReportMonth(month: string): boolean {
  if (typeof month !== "string" || !/^\d{4}-\d{2}$/.test(month)) {
    return false;
  }
  const monthNumber = Number(month.slice(5, 7));
  return monthNumber >= 1 && monthNumber <= 12;
}

/** R22–R25, Q4 (proposed): every area and item exists at 0, with no families yet. */
function makeEmptyReport(): MonthlyReport {
  const byArea = {} as Record<Area, number>;
  for (const area of AREAS) byArea[area] = 0;
  return {
    familiesServed: 0,
    byArea,
    stockUsed: emptyStock(),
    notServed: [],
  };
}

/**
 * R22–R25, Q1/Q2 (proposed): only a successful ration whose entered date is an
 * exact valid date in the selected calendar month and year counts. The record
 * must also belong to a registered family in a valid area and have usable
 * package quantities so every report section uses the same set of records.
 */
function isValidRationInMonth(
  ration: RationRecord,
  month: string,
  families: Family[],
): boolean {
  if (!ration || typeof ration !== "object") return false;
  if (typeof ration.date !== "string" || checkDateFormat(ration.date) !== null) {
    return false;
  }
  if (ration.date.slice(0, 7) !== month) return false;
  if (typeof ration.cnic !== "string") return false;

  const family = families.find((item) => item && item.cnic === ration.cnic);
  if (!family || !(AREAS as readonly string[]).includes(family.area)) {
    return false;
  }

  const items = ration.items as Partial<Record<Item, unknown>> | undefined;
  if (!items || typeof items !== "object") return false;
  for (const item of ITEMS) {
    const quantity = items[item];
    if (
      typeof quantity !== "number" ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      return false;
    }
  }
  return true;
}

const REPORT_ITEM_LABELS: Record<Item, string> = {
  flour: "Flour",
  rice: "Rice",
  sugar: "Sugar",
  oil: "Oil",
  daal: "Daal",
};

/** Q5 (proposed): standard CSV quoting for commas, quotes and line breaks. */
function escapeCsvField(value: string | number, forceQuotes = false): string {
  const text = String(value);
  const needsQuotes = forceQuotes || /[",\r\n]/.test(text);
  if (!needsQuotes) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * R26, R9, Q5 (proposed): builds one CSV file for the selected month.
 * The not-served list is masked with maskCnic and never includes full CNICs,
 * phone numbers or incomes.
 */
export function makeMonthlyReportCsv(
  month: string,
  report: MonthlyReport,
  getFamily: (cnic: string) => Family | undefined,
): { filename: string; content: string } {
  const rows: string[] = [];
  const addRow = (fields: Array<string | number>): void => {
    rows.push(fields.map((field) => escapeCsvField(field)).join(","));
  };

  addRow(["section", "label", "value", "unit", "name", "masked_cnic"]);
  addRow(["report", "Month", month, "", "", ""]);
  addRow(["summary", "Total families served", report.familiesServed, "", "", ""]);

  for (const area of AREAS) {
    addRow(["area", area, report.byArea[area] ?? 0, "", "", ""]);
  }

  for (const item of ITEMS) {
    addRow([
      "stock_used",
      REPORT_ITEM_LABELS[item],
      report.stockUsed[item] ?? 0,
      ITEM_UNITS[item],
      "",
      "",
    ]);
  }

  for (const cnic of report.notServed) {
    const family = getFamily(cnic);
    rows.push(
      [
        escapeCsvField("not_served"),
        escapeCsvField(""),
        escapeCsvField(""),
        escapeCsvField(""),
        escapeCsvField(family?.name ?? "", true),
        escapeCsvField(maskCnic(cnic)),
      ].join(","),
    );
  }

  return {
    filename: `ration-report-${month}.csv`,
    content: rows.join("\n"),
  };
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  const state = readState(saved);

  return {
    registerFamily(input: FamilyInput): Result<{ status: Status }> {
      // R1: trim the name before checking and saving.
      const name = trimName(input.name);

      // R10: check every field in a fixed order and keep one message per bad field.
      const errors: string[] = [];
      const nameError = checkName(name);
      if (nameError) errors.push(nameError);

      const cnicError = checkCnic(input.cnic);
      if (cnicError) errors.push(cnicError);

      const phoneError = checkPhone(input.phone);
      if (phoneError) errors.push(phoneError);

      const areaError = checkArea(input.area);
      if (areaError) errors.push(areaError);

      const membersError = checkMembers(input.members);
      if (membersError) errors.push(membersError);

      const incomeError = checkIncome(input.income);
      if (incomeError) errors.push(incomeError);

      // R7: the duplicate check runs only after the CNIC format is valid,
      // and only the masked CNIC appears in the message (R9).
      if (!cnicError && state.families.some((family) => family.cnic === input.cnic)) {
        errors.push(`A family with CNIC ${maskCnic(input.cnic)} is already registered.`);
      }

      // R10: save nothing when any check failed.
      if (errors.length > 0) {
        return { ok: false, error: errors.join("\n") };
      }

      const status = getStatus(input.income, input.members); // R8
      state.families.push({
        name,
        cnic: input.cnic,
        phone: input.phone,
        area: input.area as Area,
        members: input.members,
        income: input.income,
        status,
      });

      return { ok: true, status };
    },

    getFamily(cnic: string): Family | undefined {
      // R7: look up the exact stored CNIC.
      return state.families.find((family) => family.cnic === cnic);
    },

    // R11, R12: volunteers add stock when it arrives.
    addStock(item: string, quantity: number): Result {
      // R11, R12: check the item and quantity in a fixed order, one message per failed check.
      const errors: string[] = [];
      const itemError = checkStockItem(item);
      if (itemError) errors.push(itemError);
      const quantityError = checkStockQuantity(quantity);
      if (quantityError) errors.push(quantityError);

      // R12, R15: save nothing when any check failed.
      if (errors.length > 0) {
        return { ok: false, error: errors.join("\n") };
      }

      // R12, R15: a valid addition adds to the existing stock and never goes below 0.
      state.stock[item as Item] += quantity;
      return { ok: true };
    },

    getStock(): Record<Item, number> {
      // R11, R15: return a copy of all five stock items.
      return { ...state.stock };
    },

    getLowStockItems(): Item[] {
      // R14: warn when stock is 10 or less, including stock at 0.
      return ITEMS.filter((item) => state.stock[item] <= LOW_STOCK_THRESHOLD);
    },

    distribute(
      cnic: string,
      date: string,
      volunteerName: string,
    ): Result<{ slip: string; volunteerName: string; package: Record<Item, number> }> {
      const errors: string[] = [];

      // V2, V3: trim the volunteer name before validation, and refuse an empty result.
      const trimmedVolunteerName = trimVolunteerName(volunteerName);
      const volunteerNameError = checkVolunteerName(trimmedVolunteerName);
      if (volunteerNameError) errors.push(volunteerNameError);

      // R18: check the date format first; only a real date can be checked for the future
      // or used to compare months.
      const dateFormatError = checkDateFormat(date);
      const dateError = dateFormatError ?? checkFutureDate(date);
      if (dateError) errors.push(dateError);

      // R17, Q8 (client-confirmed): malformed CNIC gets the exact format message and
      // is never looked up as "not registered".
      const cnicError = checkCnic(cnic);
      if (cnicError) errors.push(cnicError);

      const family = cnicError
        ? undefined
        : state.families.find((item) => item.cnic === cnic);

      if (!cnicError && !family) {
        // R17, R9: well-formed but unregistered; never echo the full CNIC.
        // Q6-Q7: no family package exists, so stock cannot be evaluated safely here.
        errors.push("This CNIC is not registered.");
      }

      if (family) {
        // R16: review and not-eligible families are refused with a clear message.
        const eligibilityError = checkEligibility(family);
        if (eligibilityError) errors.push(eligibilityError);

        // R18: a family gets ration only once in the same month, when the date is usable.
        if (!dateFormatError) {
          const monthlyError = checkMonthlyLimit(state.rations, cnic, date);
          if (monthlyError) errors.push(monthlyError);
        }

        // R13, R19: choose the package by family size and check every item.
        const rationPackage = getPackage(family.members);
        const stockError = checkStockForPackage(state.stock, rationPackage.items);
        if (stockError) errors.push(stockError);
      }

      // Q6 (client-confirmed): show every applicable refusal error together and
      // change nothing when any check failed.
      if (errors.length > 0) {
        return { ok: false, error: errors.join("\n") };
      }

      if (!family) {
        // Unreachable after the error return above; keeps TypeScript safe.
        return { ok: false, error: "This CNIC is not registered." };
      }

      // R19, R20, R21: change stock, rations and slip counter only after all checks pass.
      const rationPackage = getPackage(family.members);
      const slip = makeSlip(state.nextSlip);
      deductStock(state.stock, rationPackage.items);
      state.rations.push({
        slip,
        cnic: family.cnic,
        date,
        volunteerName: trimmedVolunteerName,
        packageName: rationPackage.name,
        items: { ...rationPackage.items },
      });
      state.nextSlip += 1;

      return {
        ok: true,
        slip,
        volunteerName: trimmedVolunteerName,
        package: { ...rationPackage.items },
      };
    },

    getMonthlyReport(month: string): MonthlyReport {
      // Q1 (proposed): an invalid or missing month returns a safe zero report.
      if (!isValidReportMonth(month)) return makeEmptyReport();

      // R22–R24, Q1/Q2 (proposed): count successful distributions in this exact month/year.
      const report = makeEmptyReport();
      const servedCnics = new Set<string>();
      for (const ration of state.rations) {
        if (!isValidRationInMonth(ration, month, state.families)) continue;
        const family = state.families.find((item) => item.cnic === ration.cnic);
        if (!family) continue;

        report.familiesServed += 1;
        report.byArea[family.area as Area] += 1;
        for (const item of ITEMS) {
          report.stockUsed[item] += ration.items[item];
        }
        servedCnics.add(family.cnic);
      }

      // R25, Q3 (proposed): eligible families not served in this month, in registration order.
      for (const family of state.families) {
        if (
          family &&
          family.status === "eligible" &&
          !servedCnics.has(family.cnic)
        ) {
          report.notServed.push(family.cnic);
        }
      }

      return report;
    },

    getData(): DeskData {
      return {
        families: state.families.map((family) => ({ ...family })),
        stock: { ...state.stock },
        rations: state.rations.map((ration) => ({
          ...ration,
          items: { ...ration.items },
        })),
        nextSlip: state.nextSlip,
      };
    },
  };
}
