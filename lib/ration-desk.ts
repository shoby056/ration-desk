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
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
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

type DeskState = {
  families: Family[];
  stock: Record<Item, number>;
  rations: unknown[]; // untouched until Feature 3
  nextSlip: number; // untouched until Feature 2/3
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

  return {
    families: Array.isArray(data.families) ? data.families : [],
    stock,
    rations: Array.isArray(data.rations) ? data.rations : [],
    nextSlip: typeof data.nextSlip === "number" ? data.nextSlip : 1,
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

    // Features 3-4 are built later. These stubs keep the desk complete for now.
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

    distribute(): Result<{ slip: string; package: Record<Item, number> }> {
      return { ok: false, error: "Distribution is not built yet." };
    },

    getMonthlyReport(): MonthlyReport {
      const byArea = {} as Record<Area, number>;
      for (const area of AREAS) byArea[area] = 0;
      return {
        familiesServed: 0,
        byArea,
        stockUsed: emptyStock(),
        notServed: [],
      };
    },

    getData(): DeskData {
      return {
        families: state.families.map((family) => ({ ...family })),
        stock: { ...state.stock },
        rations: [...state.rations],
        nextSlip: state.nextSlip,
      };
    },
  };
}
