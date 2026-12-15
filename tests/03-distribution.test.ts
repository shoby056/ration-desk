import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRationDesk,
  maskCnic,
  type FamilyInput,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Feature 3: Distribution day. One or more tests per acceptance criterion in
// specs/03-distribution/spec.md. Tests cover the client-confirmed decisions
// (Q8 invalid CNIC exact message, Q4 future-date rejection, Q6 all applicable
// errors together) and the documented proposed assumptions for the remaining
// decisions; those assumptions remain pending client approval.
//
// Dates are tested against a fixed local time so future-date and calendar-month
// boundaries are deterministic. The exact-equality tests follow the documented
// Q11 assumption (also exercised by R20-d).

const ALL_ITEMS: Item[] = ["flour", "rice", "sugar", "oil", "daal"];

// Fix the desk clock at local noon on 2026-12-15 for deterministic date tests.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

const SMALL: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

const LARGE: Record<Item, number> = {
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
};

const DATE_FORMAT_ERROR = "Enter the distribution date as YYYY-MM-DD.";
const DATE_REAL_ERROR = "Enter a real calendar date as YYYY-MM-DD.";
const FUTURE_DATE_ERROR = "Distribution date cannot be in the future.";
const CNIC_FORMAT_ERROR = "Invalid CNIC format.";
const UNREGISTERED_ERROR = "This CNIC is not registered.";
const REVIEW_ERROR = "This family needs supervisor review before ration can be given.";
const NOT_ELIGIBLE_ERROR = "This family is not eligible for ration.";
const MONTHLY_ERROR = "This family has already received ration this month.";
const VOLUNTEER = "Fatima Khan";
const VOLUNTEER_ERROR = "Volunteer name is required.";
const shortStockError = (details: string): string =>
  `Not enough stock to give the full package. Short items: ${details}.`;

type Stock = Record<Item, number>;

type RationRecord = {
  slip?: string;
  cnic?: string;
  date?: string;
  volunteerName?: string;
  packageName?: string;
  items?: Record<Item, number>;
};

type SavedData = {
  families?: unknown[];
  stock?: Stock;
  rations?: RationRecord[];
  nextSlip?: number;
};

/** A family that passes every Feature 1 rule. Each test changes only what it needs. */
const validFamily = (overrides: Partial<FamilyInput> = {}): FamilyInput => ({
  name: "Ayesha Bibi",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 20000, // Rs 20,000 / 4 = Rs 5,000 each: eligible, Small
  ...overrides,
});

const AYESHA = validFamily();

const SARA = validFamily({
  name: "Sara Bibi",
  cnic: "42101-7654321-2",
  phone: "03007654321",
  area: "Korangi",
});

const REVIEW_FAMILY = validFamily({
  name: "Nadia Bibi",
  cnic: "42101-2222222-2",
  phone: "03002222222",
  area: "Malir",
  members: 1,
  income: 10000, // Rs 10,000 each: review
});

const NOT_ELIGIBLE_FAMILY = validFamily({
  name: "Sana Bibi",
  cnic: "42101-3333333-3",
  phone: "03003333333",
  area: "Lyari",
  members: 1,
  income: 13000, // Rs 13,000 each: not eligible
});

const LARGE_FAMILY = validFamily({
  name: "Bilal Khan",
  cnic: "42101-1111111-3",
  phone: "03001111113",
  area: "Lyari",
  members: 5,
  income: 20000, // Rs 4,000 each: eligible, Large
});

const stockOf = (quantity: number): Stock => ({
  flour: quantity,
  rice: quantity,
  sugar: quantity,
  oil: quantity,
  daal: quantity,
});

/** Local calendar date offset from today in YYYY-MM-DD form, for future-date tests. */
const localDatePlusDays = (days: number): string => {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Builds a desk with the given stock and registered families.
 * Stock is restored from saved desk data so each test starts with exact quantities.
 */
const makeDesk = (stock: Stock, families: FamilyInput[] = [AYESHA]): RationDesk => {
  const desk = createRationDesk({
    families: [],
    stock,
    rations: [],
    nextSlip: 1,
  });

  for (const family of families) {
    const result = desk.registerFamily(family);
    if (!result.ok) {
      throw new Error(`Test setup could not register family: ${result.error}`);
    }
  }

  return desk;
};

/** Existing Feature 3 tests pass a valid Volunteer Name unless testing Change 1. */
const distribute = (
  desk: RationDesk,
  cnic: string,
  date: string,
  volunteerName = VOLUNTEER,
) => desk.distribute(cnic, date, volunteerName);

const dataOf = (desk: RationDesk): SavedData => desk.getData() as SavedData;

const rationsOf = (desk: RationDesk): RationRecord[] => dataOf(desk).rations ?? [];

/** Full copy of the desk data, including stock, rations and slip counter. */
const snapshot = (desk: RationDesk): SavedData =>
  JSON.parse(JSON.stringify(desk.getData())) as SavedData;

const sameSnapshot = (actual: SavedData, expected: SavedData): void => {
  expect(actual).toEqual(expected);
};

const expectAccepted = (
  result: ReturnType<RationDesk["distribute"]>,
): { ok: true; slip: string; volunteerName: string; package: Record<Item, number> } => {
  if (!result.ok) {
    throw new Error(`Expected distribution to succeed, but it was refused: ${result.error}`);
  }
  expect(result.slip.trim().length).toBeGreaterThan(0);
  return result;
};

const refusalError = (result: ReturnType<RationDesk["distribute"]>): string => {
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected distribution to be refused, but it succeeded.");
  }
  expect(result.error.trim().length).toBeGreaterThan(0);
  return result.error;
};

const expectPackage = (
  actual: Record<Item, number>,
  expected: Record<Item, number>,
): void => {
  for (const item of ALL_ITEMS) {
    expect(actual[item]).toBe(expected[item]);
  }
};

const errorLines = (error: string): string[] =>
  error.split("\n").filter((line) => line.trim().length > 0);

const expectRefusedUnchanged = (
  desk: RationDesk,
  result: ReturnType<RationDesk["distribute"]>,
  before: SavedData,
  expectedMessage?: string,
): string => {
  const error = refusalError(result);
  if (expectedMessage !== undefined) {
    expect(error).toBe(expectedMessage);
  }
  // R19, R20-c, R21-c: a refusal changes neither stock nor slip counter, and saves no ration.
  sameSnapshot(snapshot(desk), before);
  expect(dataOf(desk).nextSlip).toBe(before.nextSlip);
  return error;
};

describe("R16: only eligible families get ration", () => {
  it("R16-a: an eligible family receives the Small package, a ration record and a slip", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    const accepted = expectAccepted(result);
    expectPackage(accepted.package, SMALL);
    expect(desk.getStock()).toEqual({
      flour: 20,
      rice: 25,
      sugar: 28,
      oil: 28,
      daal: 28,
    });
    expect(rationsOf(desk)).toHaveLength(1);
    expect(rationsOf(desk)[0].slip).toBe(accepted.slip);
    expect(rationsOf(desk)[0].cnic).toBe(AYESHA.cnic);
    expect(desk.getFamily(AYESHA.cnic)?.name).toBe("Ayesha Bibi");
    expect(snapshot(desk).families).toEqual(before.families);
    expect(snapshot(desk)).not.toEqual(before);
  });

  it("R16-b: a review family is refused with a clear message and nothing changes", () => {
    const desk = makeDesk(stockOf(30), [REVIEW_FAMILY]);
    const before = snapshot(desk);

    const result = distribute(desk, REVIEW_FAMILY.cnic, "2026-12-14");

    expectRefusedUnchanged(desk, result, before, REVIEW_ERROR);
  });

  it("R16-c: a not-eligible family is refused with a clear message and nothing changes", () => {
    const desk = makeDesk(stockOf(30), [NOT_ELIGIBLE_FAMILY]);
    const before = snapshot(desk);

    const result = distribute(desk, NOT_ELIGIBLE_FAMILY.cnic, "2026-12-14");

    expectRefusedUnchanged(desk, result, before, NOT_ELIGIBLE_ERROR);
  });

  it("R16-d: a refused distribution adds no ration to an eligible family's history", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 }, [AYESHA]);
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError("flour (need 10, have 9)"),
    );
    expect(rationsOf(desk)).toHaveLength(0);
  });
});

describe("R17: CNIC lookup", () => {
  const UNREGISTERED_CNIC = "42101-7654321-9";

  it("R17-a: an unregistered valid CNIC is refused and nothing changes", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);

    const result = distribute(desk, UNREGISTERED_CNIC, "2026-12-14");

    expectRefusedUnchanged(desk, result, before, UNREGISTERED_ERROR);
  });

  it("R17-b: a badly formatted unregistered CNIC is refused with exactly Invalid CNIC format. and no echo", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);
    const malformed = "4210112345671";

    const result = distribute(desk, malformed, "2026-12-14");

    const error = expectRefusedUnchanged(desk, result, before, CNIC_FORMAT_ERROR);
    expect(error).not.toContain(malformed);
  });

  it("R17-c: a registered CNIC with a leading space is refused with exactly Invalid CNIC format.", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);

    const result = distribute(desk, ` ${AYESHA.cnic}`, "2026-12-14");

    const error = expectRefusedUnchanged(desk, result, before, CNIC_FORMAT_ERROR);
    expect(error).not.toContain(AYESHA.cnic);
  });

  it("R17-d: an unregistered CNIC refusal never contains the full CNIC", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);

    const result = distribute(desk, UNREGISTERED_CNIC, "2026-12-14");

    const error = expectRefusedUnchanged(desk, result, before, UNREGISTERED_ERROR);
    expect(error).not.toContain(UNREGISTERED_CNIC);
  });

  it("R17-e: malformed CNIC variants show exactly Invalid CNIC format. and never not registered", () => {
    const malformedCnis = [
      "42101-1234567",
      "4210-1234567-1",
      "42101-123456-1",
      "42101-1234567-12",
      "42101-1234567-A",
      "42101-1234567-1 ",
    ];

    for (const malformed of malformedCnis) {
      const desk = makeDesk(stockOf(30));
      const before = snapshot(desk);

      const result = distribute(desk, malformed, "2026-12-14");

      const error = expectRefusedUnchanged(desk, result, before, CNIC_FORMAT_ERROR);
      expect(error).not.toContain(malformed);
    }
  });

  it("R17-a/R18-h/Q6: unregistered CNIC with a future date shows both errors and no CNIC echo", () => {
    const stock = { ...SMALL, flour: 9 };
    const desk = makeDesk(stock);
    const before = snapshot(desk);

    const result = distribute(desk, UNREGISTERED_CNIC, localDatePlusDays(1));

    const error = expectRefusedUnchanged(desk, result, before);
    expect(errorLines(error)).toHaveLength(2);
    expect(errorLines(error)).toContain(FUTURE_DATE_ERROR);
    expect(errorLines(error)).toContain(UNREGISTERED_ERROR);
    expect(error).not.toContain(UNREGISTERED_CNIC);
    expect(desk.getStock()).toEqual(stock);
  });
});

describe("R18: a family gets ration only once a month", () => {
  it("R18-a: a second request later in the same month is refused and nothing changes", () => {
    const desk = makeDesk(stockOf(30));

    expectAccepted(distribute(desk, AYESHA.cnic, "2026-12-05"));
    const before = snapshot(desk);

    const second = distribute(desk, AYESHA.cnic, "2026-12-12");

    expectRefusedUnchanged(desk, second, before, MONTHLY_ERROR);
    expect(rationsOf(desk)).toHaveLength(1);
  });

  it("R18-b: a new calendar month is allowed across the Dec 31 to Jan 1 boundary", () => {
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0, 0));
    const desk = makeDesk(stockOf(30));

    const first = distribute(desk, AYESHA.cnic, "2026-12-31");
    const second = distribute(desk, AYESHA.cnic, "2027-01-01");

    expect(expectAccepted(first).slip).toBe("1");
    expect(expectAccepted(second).slip).toBe("2");
    expect(rationsOf(desk)).toHaveLength(2);
    expect(desk.getStock()).toEqual({
      flour: 10,
      rice: 20,
      sugar: 26,
      oil: 26,
      daal: 26,
    });
  });

  it("R18-c: the same family is refused twice in one calendar month from Dec 1 to Dec 31", () => {
    vi.setSystemTime(new Date(2026, 11, 31, 12, 0, 0));
    const desk = makeDesk(stockOf(30));

    expectAccepted(distribute(desk, AYESHA.cnic, "2026-12-01"));
    const before = snapshot(desk);

    const second = distribute(desk, AYESHA.cnic, "2026-12-31");

    expectRefusedUnchanged(desk, second, before, MONTHLY_ERROR);
    expect(rationsOf(desk)).toHaveLength(1);
  });

  it("R18-d: the entered distribution date, not today, decides the month", () => {
    const desk = makeDesk(stockOf(30));

    expectAccepted(distribute(desk, AYESHA.cnic, "2026-11-15"));
    const before = snapshot(desk);

    const repeatedNovember = distribute(desk, AYESHA.cnic, "2026-11-20");
    expectRefusedUnchanged(desk, repeatedNovember, before, MONTHLY_ERROR);

    const december = distribute(desk, AYESHA.cnic, "2026-12-01");
    expect(expectAccepted(december).slip).toBe("2");
    expect(rationsOf(desk)).toHaveLength(2);
    expect(rationsOf(desk)[0].date).toBe("2026-11-15");
    expect(rationsOf(desk)[1].date).toBe("2026-12-01");
  });

  it("R18-e: a refused shortage attempt does not count, so a later retry in the same month succeeds", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 }, [AYESHA]);
    const before = snapshot(desk);

    const refused = distribute(desk, AYESHA.cnic, "2026-12-10");
    expectRefusedUnchanged(
      desk,
      refused,
      before,
      shortStockError("flour (need 10, have 9)"),
    );

    expect(desk.addStock("flour", 1).ok).toBe(true);
    const retry = distribute(desk, AYESHA.cnic, "2026-12-12");

    expect(expectAccepted(retry).slip).toBe("1");
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
    expect(rationsOf(desk)).toHaveLength(1);
  });

  it("R18-f: two different eligible families can both receive ration in the same month", () => {
    const desk = makeDesk(stockOf(30), [AYESHA, SARA]);

    const first = distribute(desk, AYESHA.cnic, "2026-12-05");
    const second = distribute(desk, SARA.cnic, "2026-12-06");

    expectPackage(expectAccepted(first).package, SMALL);
    expectPackage(expectAccepted(second).package, SMALL);
    expect(rationsOf(desk)).toHaveLength(2);
  });

  it("R18-g: empty, malformed, impossible, and date-time inputs are refused and nothing changes", () => {
    const invalidDates: Array<[string, string]> = [
      ["", DATE_FORMAT_ERROR],
      ["2026-12-1", DATE_FORMAT_ERROR],
      ["14-12-2026", DATE_FORMAT_ERROR],
      ["2026-02-30", DATE_REAL_ERROR],
      ["2025-02-29", DATE_REAL_ERROR],
      ["2026-13-01", DATE_REAL_ERROR],
      ["0000-01-01", DATE_REAL_ERROR],
      ["2026-12-14T00:00:00", DATE_FORMAT_ERROR],
      ["2026-12-14 ", DATE_FORMAT_ERROR],
    ];

    for (const [invalidDate, expectedError] of invalidDates) {
      const desk = makeDesk(stockOf(30));
      const before = snapshot(desk);

      const result = distribute(desk, AYESHA.cnic, invalidDate);

      expectRefusedUnchanged(desk, result, before, expectedError);
    }
  });

  it("R18-g: a valid backdated date is accepted when all other checks pass", () => {
    const desk = makeDesk(stockOf(30));
    const backdated = "2026-11-20";

    const result = distribute(desk, AYESHA.cnic, backdated);

    expect(expectAccepted(result).slip).toBe("1");
    expect(rationsOf(desk)).toHaveLength(1);
    expect(rationsOf(desk)[0].date).toBe(backdated);
  });

  it("R18-h: a future date is refused with a clear future-date message and nothing changes", () => {
    const desk = makeDesk(stockOf(30));
    const before = snapshot(desk);
    const futureDate = localDatePlusDays(1);

    const result = distribute(desk, AYESHA.cnic, futureDate);

    expectRefusedUnchanged(desk, result, before, FUTURE_DATE_ERROR);
    expect(desk.getStock()).toEqual(stockOf(30));
    expect(rationsOf(desk)).toHaveLength(0);
  });
});

describe("R19: package size and stock sufficiency", () => {
  it("R19-a: a Small family with flour 9 is refused and nothing changes", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 }, [AYESHA]);
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError("flour (need 10, have 9)"),
    );
    expect(desk.getStock()).toEqual({ ...SMALL, flour: 9 });
    expect(rationsOf(desk)).toHaveLength(0);
  });

  it("R19-b: a Small family is refused when any one of rice, sugar, oil or daal is short", () => {
    const shortages: Array<[Item, Stock, string]> = [
      ["rice", { ...SMALL, rice: 4 }, "rice (need 5, have 4)"],
      ["sugar", { ...SMALL, sugar: 1 }, "sugar (need 2, have 1)"],
      ["oil", { ...SMALL, oil: 1 }, "oil (need 2, have 1)"],
      ["daal", { ...SMALL, daal: 1 }, "daal (need 2, have 1)"],
    ];

    for (const [, stock, expectedDetail] of shortages) {
      const desk = makeDesk(stock, [AYESHA]);
      const before = snapshot(desk);

      const result = distribute(desk, AYESHA.cnic, "2026-12-14");

      expectRefusedUnchanged(desk, result, before, shortStockError(expectedDetail));
      expect(desk.getStock()).toEqual(stock);
    }
  });

  it("R19-c: a 5-member Large family with flour 19 is refused even though Small would fit", () => {
    const stock = { flour: 19, rice: 10, sugar: 4, oil: 4, daal: 4 };
    const desk = makeDesk(stock, [LARGE_FAMILY]);
    const before = snapshot(desk);

    const result = distribute(desk, LARGE_FAMILY.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError("flour (need 20, have 19)"),
    );
    expect(desk.getStock()).toEqual(stock);
  });

  it("R19-d: two or more short items refuse the whole request with no partial deduction", () => {
    const stock = { flour: 9, rice: 4, sugar: 1, oil: 0, daal: 0 };
    const desk = makeDesk(stock, [AYESHA]);
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError(
        "flour (need 10, have 9); rice (need 5, have 4); sugar (need 2, have 1); oil (need 2, have 0); daal (need 2, have 0)",
      ),
    );
    expect(desk.getStock()).toEqual(stock);
  });

  it("R19-f: stock one above the package for every item is accepted and leaves 1 of each", () => {
    const desk = makeDesk({ flour: 11, rice: 6, sugar: 3, oil: 3, daal: 3 }, [AYESHA]);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectPackage(expectAccepted(result).package, SMALL);
    expect(desk.getStock()).toEqual({ flour: 1, rice: 1, sugar: 1, oil: 1, daal: 1 });
    expect(rationsOf(desk)).toHaveLength(1);
  });

  it("R19-e/R20-e: stock exactly equal to the Small package is accepted and leaves 0 of each (exact boundary, documented Q11 assumption)", () => {
    const desk = makeDesk({ ...SMALL }, [AYESHA]);
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectPackage(expectAccepted(result).package, SMALL);
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
    for (const item of ALL_ITEMS) {
      expect(desk.getStock()[item]).toBeGreaterThanOrEqual(0);
    }
    expect(rationsOf(desk)).toHaveLength(1);
    expect(snapshot(desk)).not.toEqual(before);
  });

  it("R19-e/R20-e: stock exactly equal to the Large package is accepted and leaves 0 of each", () => {
    const desk = makeDesk({ ...LARGE }, [LARGE_FAMILY]);
    const before = snapshot(desk);

    const result = distribute(desk, LARGE_FAMILY.cnic, "2026-12-14");

    expectPackage(expectAccepted(result).package, LARGE);
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
    for (const item of ALL_ITEMS) {
      expect(desk.getStock()[item]).toBeGreaterThanOrEqual(0);
    }
    expect(rationsOf(desk)).toHaveLength(1);
    expect(snapshot(desk)).not.toEqual(before);
  });

  it("R19-g: a review or not-eligible family with short stock shows both eligibility and stock errors and nothing changes", () => {
    const shortStock = { ...SMALL, flour: 9 };
    const expectedStockError = shortStockError("flour (need 10, have 9)");
    const cases: Array<[FamilyInput, string]> = [
      [NOT_ELIGIBLE_FAMILY, NOT_ELIGIBLE_ERROR],
      [REVIEW_FAMILY, REVIEW_ERROR],
    ];

    for (const [family, expectedEligibilityError] of cases) {
      const desk = makeDesk(shortStock, [family]);
      const before = snapshot(desk);

      const result = distribute(desk, family.cnic, "2026-12-14");

      const error = expectRefusedUnchanged(desk, result, before);
      const lines = errorLines(error);
      expect(lines).toHaveLength(2);
      expect(lines).toContain(expectedEligibilityError);
      expect(lines).toContain(expectedStockError);
      expect(desk.getStock()).toEqual(shortStock);
      expect(rationsOf(desk)).toHaveLength(0);
    }
  });

  it("R19-g: future date, not-eligible status, and short stock report all three errors together", () => {
    const shortStock = { ...SMALL, flour: 9 };
    const desk = makeDesk(shortStock, [NOT_ELIGIBLE_FAMILY]);
    const before = snapshot(desk);

    const result = distribute(desk, NOT_ELIGIBLE_FAMILY.cnic, localDatePlusDays(2));

    const error = expectRefusedUnchanged(desk, result, before);
    const lines = errorLines(error);
    expect(lines).toHaveLength(3);
    expect(lines).toContain(FUTURE_DATE_ERROR);
    expect(lines).toContain(NOT_ELIGIBLE_ERROR);
    expect(lines).toContain(shortStockError("flour (need 10, have 9)"));
    expect(desk.getStock()).toEqual(shortStock);
    expect(rationsOf(desk)).toHaveLength(0);
  });

  it("R19-h: a short-stock refusal names every insufficient item with required and available amounts", () => {
    const stock = { flour: 9, rice: 4, sugar: 1, oil: 0, daal: 1 };
    const desk = makeDesk(stock, [AYESHA]);
    const before = snapshot(desk);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError(
        "flour (need 10, have 9); rice (need 5, have 4); sugar (need 2, have 1); oil (need 2, have 0); daal (need 2, have 1)",
      ),
    );
    expect(desk.getStock()).toEqual(stock);
    expect(rationsOf(desk)).toHaveLength(0);
  });
});

describe("R20: giving ration reduces stock", () => {
  it("R20-a: a Small distribution reduces stock from 30/20/10/10/10 to 20/15/8/8/8", () => {
    const desk = makeDesk(
      { flour: 30, rice: 20, sugar: 10, oil: 10, daal: 10 },
      [AYESHA],
    );

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectPackage(expectAccepted(result).package, SMALL);
    expect(desk.getStock()).toEqual({ flour: 20, rice: 15, sugar: 8, oil: 8, daal: 8 });
  });

  it("R20-b: a Large distribution reduces stock from 30 each to 10/20/26/26/26", () => {
    const desk = makeDesk(stockOf(30), [LARGE_FAMILY]);

    const result = distribute(desk, LARGE_FAMILY.cnic, "2026-12-14");

    expectPackage(expectAccepted(result).package, LARGE);
    expect(desk.getStock()).toEqual({ flour: 10, rice: 20, sugar: 26, oil: 26, daal: 26 });
  });

  it("R20-c: a refused request leaves all five stock values unchanged", () => {
    const stock = { ...SMALL, flour: 9 };
    const desk = makeDesk(stock, [AYESHA]);
    const before = snapshot(desk);
    const stockBefore = desk.getStock();

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError("flour (need 10, have 9)"),
    );
    expect(desk.getStock()).toEqual(stockBefore);
  });

  it("R20-d: two Small distributions deduct cumulatively and accept exact flour equality on the second", () => {
    const desk = makeDesk(stockOf(20), [AYESHA, SARA]);

    const first = distribute(desk, AYESHA.cnic, "2026-12-14");
    expectPackage(expectAccepted(first).package, SMALL);
    expect(desk.getStock()).toEqual({ flour: 10, rice: 15, sugar: 18, oil: 18, daal: 18 });

    // Flour is exactly 10 here, the Small requirement: the exact-equality boundary.
    const second = distribute(desk, SARA.cnic, "2026-12-15");
    expectPackage(expectAccepted(second).package, SMALL);
    expect(desk.getStock()).toEqual({ flour: 0, rice: 10, sugar: 16, oil: 16, daal: 16 });
    expect(rationsOf(desk)).toHaveLength(2);
  });

  it("R20/S6: low-stock warnings update after a successful distribution and stay unchanged after refusal", () => {
    const desk = makeDesk(
      { flour: 20, rice: 15, sugar: 12, oil: 12, daal: 12 },
      [AYESHA],
    );
    expect(desk.getLowStockItems()).toEqual([]);

    expectAccepted(distribute(desk, AYESHA.cnic, "2026-12-14"));
    expect(desk.getStock()).toEqual({
      flour: 10,
      rice: 10,
      sugar: 10,
      oil: 10,
      daal: 10,
    });
    expect(desk.getLowStockItems()).toEqual(ALL_ITEMS);

    const before = snapshot(desk);
    const refused = distribute(desk, AYESHA.cnic, "2026-12-15");
    expectRefusedUnchanged(desk, refused, before, MONTHLY_ERROR);
    expect(desk.getLowStockItems()).toEqual(ALL_ITEMS);
  });
});

describe("R21: every ration gets a slip number, with masked CNIC and all five quantities", () => {
  it("R21-a/S4-a: the first successful slip is 1, is stored with all five quantities, and masks the CNIC", () => {
    const desk = makeDesk(stockOf(30), [AYESHA]);

    const result = distribute(desk, AYESHA.cnic, "2026-12-14");

    const accepted = expectAccepted(result);
    expect(accepted.slip).toBe("1");
    expectPackage(accepted.package, SMALL);
    for (const item of ALL_ITEMS) {
      expect(accepted.package[item]).toBe(SMALL[item]);
    }

    const rations = rationsOf(desk);
    expect(rations).toHaveLength(1);
    expect(rations[0]).toMatchObject({
      slip: "1",
      cnic: AYESHA.cnic,
      date: "2026-12-14",
      packageName: "Small",
      items: SMALL,
    });

    // R9, S4-a, S4-b: the family details exist for the slip, but only the masked CNIC is shown.
    const family = desk.getFamily(AYESHA.cnic);
    expect(family).toBeDefined();
    expect(family?.name).toBe("Ayesha Bibi");
    expect(family?.area).toBe("Orangi");
    expect(maskCnic(family!.cnic)).toBe("42101-*******-1");
    expect(JSON.stringify(accepted)).not.toContain(AYESHA.cnic);
    expect(JSON.stringify(accepted)).not.toContain(maskCnic(AYESHA.cnic).replace(/\*/g, ""));
  });

  it("R21-b: two successful rations get separate slips that increase by one", () => {
    const desk = makeDesk(stockOf(30), [AYESHA, SARA]);

    const first = distribute(desk, AYESHA.cnic, "2026-12-14");
    const second = distribute(desk, SARA.cnic, "2026-12-15");

    const firstSlip = expectAccepted(first).slip;
    const secondSlip = expectAccepted(second).slip;
    expect(firstSlip).toBe("1");
    expect(secondSlip).toBe("2");
    expect(secondSlip).not.toBe(firstSlip);
    expect(rationsOf(desk).map((ration) => ration.slip)).toEqual(["1", "2"]);
  });

  it("R21-c: refused attempts never consume a slip number", () => {
    const desk = makeDesk(stockOf(30), [AYESHA, SARA]);

    const beforeFirst = snapshot(desk);
    const malformed = distribute(desk, "4210112345671", "2026-12-14");
    expectRefusedUnchanged(desk, malformed, beforeFirst, CNIC_FORMAT_ERROR);

    const first = distribute(desk, AYESHA.cnic, "2026-12-14");
    expect(expectAccepted(first).slip).toBe("1");

    const beforeSecond = snapshot(desk);
    const future = distribute(desk, SARA.cnic, localDatePlusDays(1));
    expectRefusedUnchanged(desk, future, beforeSecond, FUTURE_DATE_ERROR);

    const second = distribute(desk, SARA.cnic, "2026-12-15");
    expect(expectAccepted(second).slip).toBe("2");
    expect(rationsOf(desk)).toHaveLength(2);
  });

  it("R21-d: the slip and slip counter survive save and reload, and numbering continues", () => {
    const desk = makeDesk(stockOf(40), [AYESHA, SARA]);

    const first = distribute(desk, AYESHA.cnic, "2026-12-14");
    const firstAccepted = expectAccepted(first);
    expect(firstAccepted.slip).toBe("1");
    const saved = desk.getData();

    const reopened = createRationDesk(saved);
    expect(snapshot(reopened)).toEqual(snapshot(desk));

    const second = distribute(reopened, SARA.cnic, "2026-12-15");
    const secondAccepted = expectAccepted(second);
    expect(secondAccepted.slip).toBe("2");
    const rations = rationsOf(reopened);

    expect(rations).toHaveLength(2);
    expect(rations[0].slip).toBe("1");
    expect(rations[1].slip).toBe("2");
    expect(dataOf(reopened).nextSlip).toBe(3);
  });

  it("R21-e: slip numbering continues across a month and year boundary without resetting", () => {
    vi.setSystemTime(new Date(2027, 0, 15, 12, 0, 0));
    const desk = makeDesk(stockOf(30), [AYESHA]);

    const first = distribute(desk, AYESHA.cnic, "2026-12-31");
    const second = distribute(desk, AYESHA.cnic, "2027-01-01");

    expect(expectAccepted(first).slip).toBe("1");
    expect(expectAccepted(second).slip).toBe("2");
    expect(rationsOf(desk).map((ration) => ration.slip)).toEqual(["1", "2"]);
  });
});

describe("Change 1: Volunteer Name", () => {
  it("C1-b: an empty Volunteer Name is refused with a clear required message and nothing changes", () => {
    const desk = makeDesk(stockOf(30), [AYESHA]);
    const before = snapshot(desk);

    const result = desk.distribute(AYESHA.cnic, "2026-12-14", "");

    expectRefusedUnchanged(desk, result, before, VOLUNTEER_ERROR);
    expect(rationsOf(desk)).toHaveLength(0);
    expect(JSON.stringify(desk.getData())).not.toContain("volunteerName");
  });

  it("C1-c: whitespace-only Volunteer Name values are refused and nothing changes", () => {
    for (const volunteerName of ["   ", "\t\t", " \n  "]) {
      const desk = makeDesk(stockOf(30), [AYESHA]);
      const before = snapshot(desk);

      const result = desk.distribute(AYESHA.cnic, "2026-12-14", volunteerName);

      expectRefusedUnchanged(desk, result, before, VOLUNTEER_ERROR);
      expect(rationsOf(desk)).toHaveLength(0);
      expect(JSON.stringify(desk.getData())).not.toContain("volunteerName");
    }
  });

  it("C1-d: leading and trailing spaces are trimmed before saving and returning", () => {
    const desk = makeDesk(stockOf(30), [AYESHA]);

    const result = desk.distribute(AYESHA.cnic, "2026-12-14", "  Fatima Khan  ");

    const accepted = expectAccepted(result);
    expect(accepted.volunteerName).toBe(VOLUNTEER);
    const rations = rationsOf(desk);
    expect(rations).toHaveLength(1);
    expect(rations[0].volunteerName).toBe(VOLUNTEER);
    expect(JSON.stringify(desk.getData())).not.toContain("  Fatima Khan  ");
  });

  it("C1-e: a successful distribution result and saved record contain the volunteer name for the slip", () => {
    const desk = makeDesk(stockOf(30), [AYESHA]);

    const result = desk.distribute(AYESHA.cnic, "2026-12-14", "Sara Ahmed");

    const accepted = expectAccepted(result);
    expect(accepted.volunteerName).toBe("Sara Ahmed");
    expect(accepted.slip).toBe("1");
    expect(rationsOf(desk)[0]).toMatchObject({
      slip: "1",
      volunteerName: "Sara Ahmed",
      cnic: AYESHA.cnic,
      date: "2026-12-14",
      packageName: "Small",
      items: SMALL,
    });
  });

  it("C1-f: a refused distribution with a valid Volunteer Name creates or modifies no record and saves no name", () => {
    const desk = makeDesk({ ...SMALL, flour: 9 }, [AYESHA]);
    const before = snapshot(desk);

    const result = desk.distribute(AYESHA.cnic, "2026-12-14", "Fatima Khan");

    expectRefusedUnchanged(
      desk,
      result,
      before,
      shortStockError("flour (need 10, have 9)"),
    );
    expect(rationsOf(desk)).toHaveLength(0);
    expect(JSON.stringify(desk.getData())).not.toContain("Fatima Khan");
  });

  it("C1-f: a refused later attempt cannot change an earlier saved Volunteer Name", () => {
    const desk = makeDesk(stockOf(30), [AYESHA]);
    expectAccepted(desk.distribute(AYESHA.cnic, "2026-12-14", "Fatima Khan"));
    const before = snapshot(desk);

    const refused = desk.distribute(AYESHA.cnic, "2026-12-15", "Ali Raza");

    expectRefusedUnchanged(desk, refused, before, MONTHLY_ERROR);
    const rations = rationsOf(desk);
    expect(rations).toHaveLength(1);
    expect(rations[0].volunteerName).toBe("Fatima Khan");
    expect(JSON.stringify(desk.getData())).not.toContain("Ali Raza");
  });

  it("C1-d: each saved Volunteer Name survives save and reload", () => {
    const desk = makeDesk(stockOf(40), [AYESHA, SARA]);
    expectAccepted(desk.distribute(AYESHA.cnic, "2026-12-14", "  Fatima Khan  "));
    expectAccepted(desk.distribute(SARA.cnic, "2026-12-15", "Sara Ahmed"));

    const reopened = createRationDesk(desk.getData());
    const rations = rationsOf(reopened);

    expect(rations).toHaveLength(2);
    expect(rations.map((ration) => ration.volunteerName)).toEqual([
      "Fatima Khan",
      "Sara Ahmed",
    ]);
  });
});
