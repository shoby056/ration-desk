import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as reportRules from "@/lib/ration-desk";
import {
  ITEMS,
  createRationDesk,
  maskCnic,
  type Area,
  type Family,
  type FamilyInput,
  type Item,
  type MonthlyReport,
  type RationDesk,
} from "@/lib/ration-desk";

// Feature 4: Monthly report. Automated tests for R22–R26 acceptance criteria in
// specs/04-report/spec.md. Q1–Q5 remain proposed assumptions pending client
// approval; these tests follow the documented proposed defaults without treating
// them as confirmed client decisions.
//
// R25-g (screen masking) and S1–S7 (page and browser download) are manual checks
// on /report because no DOM test tool is installed. The report contract returns
// CNICs internally in MonthlyReport.notServed as fixed by lib/ration-desk.ts; the
// page and CSV helper must mask them.

const ALL_ITEMS: Item[] = [...ITEMS];

type Stock = Record<Item, number>;

// Fix the desk clock late enough to distribute into both 2026-12 and 2027-01.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2027, 1, 15, 12, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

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
  members: 5,
  income: 25000, // Rs 25,000 / 5 = Rs 5,000 each: eligible, Large
});

const BILAL = validFamily({
  name: "Bilal Ahmed",
  cnic: "42101-3333333-3",
  phone: "03003333333",
  area: "Lyari",
});

const FARAH = validFamily({
  name: "Farah Bibi",
  cnic: "42101-4444444-4",
  phone: "03004444444",
  area: "Orangi",
});

const HINA = validFamily({
  name: "Hina Bibi",
  cnic: "42101-5555555-5",
  phone: "03005555555",
  area: "Malir",
  members: 2,
  income: 10000, // Rs 10,000 / 2 = Rs 5,000 each: eligible, Small
});

const NADIA = validFamily({
  name: "Nadia Bibi",
  cnic: "42101-2222222-2",
  phone: "03002222222",
  area: "Malir",
  members: 1,
  income: 10000, // Rs 10,000 each: review
});

const SANA = validFamily({
  name: "Sana Bibi",
  cnic: "42101-6666666-6",
  phone: "03006666666",
  area: "Lyari",
  members: 1,
  income: 13000, // Rs 13,000 each: not eligible
});

const QUOTED_NAME_FAMILY = validFamily({
  name: 'Ayesha "Bibi", Jr',
  cnic: "42101-7777777-7",
  phone: "03007777777",
  area: "Orangi",
  members: 2,
  income: 10000, // Rs 10,000 / 2 = Rs 5,000 each: eligible
});

const stockOf = (quantity: number): Stock => ({
  flour: quantity,
  rice: quantity,
  sugar: quantity,
  oil: quantity,
  daal: quantity,
});

const zeroAreas = (): Record<Area, number> => ({
  "Naya Nazimabad": 0,
  Orangi: 0,
  Korangi: 0,
  Lyari: 0,
  Malir: 0,
});

const zeroStock = (): Record<Item, number> => ({
  flour: 0,
  rice: 0,
  sugar: 0,
  oil: 0,
  daal: 0,
});

const smallPackage = (): Record<Item, number> => ({
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
});

const largePackage = (): Record<Item, number> => ({
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
});

/** Builds a desk through Features 1–3 with the given families and stock. */
const makeDesk = (
  families: FamilyInput[] = [AYESHA],
  stock: Stock = stockOf(100),
): RationDesk => {
  const desk = createRationDesk();

  for (const family of families) {
    const result = desk.registerFamily(family);
    if (!result.ok) {
      throw new Error(`Test setup could not register family: ${result.error}`);
    }
  }

  for (const item of ALL_ITEMS) {
    if (stock[item] > 0) {
      const result = desk.addStock(item, stock[item]);
      if (!result.ok) {
        throw new Error(`Test setup could not add stock: ${result.error}`);
      }
    }
  }

  return desk;
};

const distributeOk = (
  desk: RationDesk,
  family: FamilyInput,
  date: string,
): void => {
  const result = desk.distribute(family.cnic, date, "Fatima Khan");
  if (!result.ok) {
    throw new Error(`Expected distribution to succeed, but it was refused: ${result.error}`);
  }
};

const distributeRefused = (
  desk: RationDesk,
  family: FamilyInput,
  date: string,
): string => {
  const result = desk.distribute(family.cnic, date, "Fatima Khan");
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error("Expected distribution to be refused, but it succeeded.");
  }
  expect(result.error.trim().length).toBeGreaterThan(0);
  return result.error;
};

/** Full copy of the saved desk data, including stock, rations and slip counter. */
const snapshot = (desk: RationDesk): string => JSON.stringify(desk.getData());

type CsvResult = { filename: string; content: string };
type CsvHelper = (
  month: string,
  report: MonthlyReport,
  getFamily: (cnic: string) => Family | undefined,
) => CsvResult;

/** The CSV helper is planned in specs/04-report/plan.md but not implemented yet. */
const maybeCsvHelper = (): CsvHelper | undefined => {
  const candidate = (
    reportRules as unknown as { makeMonthlyReportCsv?: unknown }
  ).makeMonthlyReportCsv;
  return typeof candidate === "function" ? (candidate as CsvHelper) : undefined;
};

const requireCsvHelper = (): CsvHelper => {
  const helper = maybeCsvHelper();
  if (!helper) {
    throw new Error("makeMonthlyReportCsv is not implemented yet.");
  }
  return helper;
};

const buildCsv = (desk: RationDesk, month: string): CsvResult => {
  const helper = requireCsvHelper();
  const report = desk.getMonthlyReport(month);
  return helper(month, report, (cnic) => desk.getFamily(cnic));
};

const csvLines = (content: string): string[] => content.split("\n");

describe("R22: total families served", () => {
  it("R22-a: total families served counts two successful distributions in selected month", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(2);
  });

  it("R22-b: refused distribution attempts are not counted", () => {
    // Exact stock for Ayesha (Small) and Sara (Large); Bilal (Small) is then refused.
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(30));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const before = snapshot(desk);
    distributeRefused(desk, BILAL, "2026-12-07");
    expect(snapshot(desk)).toBe(before);

    distributeRefused(desk, BILAL, "2026-12-08");
    expect(snapshot(desk)).toBe(before);

    const report = desk.getMonthlyReport("2026-12");

    expect(report.familiesServed).toBe(2);
  });

  it("R22-c: previous month's distribution is excluded from total", () => {
    const desk = makeDesk([BILAL, AYESHA, SARA], stockOf(100));
    distributeOk(desk, BILAL, "2026-11-20");
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const december = desk.getMonthlyReport("2026-12");
    const november = desk.getMonthlyReport("2026-11");

    expect(december.familiesServed).toBe(2);
    expect(november.familiesServed).toBe(1);
  });

  it("R22-d: December and January distributions are counted in separate years", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-31");
    distributeOk(desk, SARA, "2027-01-01");

    expect(desk.getMonthlyReport("2027-01").familiesServed).toBe(1);
    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(1);
  });

  it("R22-e: a month with no distributions reports total 0", () => {
    const desk = makeDesk([AYESHA], stockOf(100));

    const report = desk.getMonthlyReport("2026-10");

    expect(report.familiesServed).toBe(0);
  });

  it("R22-f: first and last day of month count and adjacent months do not", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-01");
    distributeOk(desk, SARA, "2026-12-31");

    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(2);
    expect(desk.getMonthlyReport("2026-11").familiesServed).toBe(0);
    expect(desk.getMonthlyReport("2027-01").familiesServed).toBe(0);
  });
});

describe("R23: families served in every area", () => {
  it("R23-a: area table includes all five areas with zero counts", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 1,
      Korangi: 1,
      Lyari: 0,
      Malir: 0,
    });
  });

  it("R23-b: multiple families in the same area are summed", () => {
    const desk = makeDesk([AYESHA, FARAH, HINA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-01");
    distributeOk(desk, FARAH, "2026-12-02");
    distributeOk(desk, HINA, "2026-12-03");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 2,
      Korangi: 0,
      Lyari: 0,
      Malir: 1,
    });
  });

  it("R23-c: previous month's area distribution is excluded", () => {
    const desk = makeDesk([BILAL, AYESHA], stockOf(100));
    distributeOk(desk, BILAL, "2026-11-20");
    distributeOk(desk, AYESHA, "2026-12-05");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 1,
      Korangi: 0,
      Lyari: 0,
      Malir: 0,
    });
  });

  it("R23-d: zero-distribution month returns every area at 0", () => {
    const desk = makeDesk([AYESHA], stockOf(100));

    const report = desk.getMonthlyReport("2026-10");

    expect(report.byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 0,
      Korangi: 0,
      Lyari: 0,
      Malir: 0,
    });
  });
});

describe("R24: stock used in the selected month", () => {
  it("R24-a: stock used sums Small and Large package quantities", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual({
      flour: 30,
      rice: 15,
      sugar: 6,
      oil: 6,
      daal: 6,
    });
  });

  it("R24-b: later stock additions are not counted as stock used", () => {
    const desk = makeDesk([AYESHA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");

    for (const item of ALL_ITEMS) {
      const result = desk.addStock(item, 50);
      expect(result.ok).toBe(true);
    }

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual(smallPackage());
  });

  it("R24-c: previous month's package is excluded from stock used", () => {
    const desk = makeDesk([BILAL, AYESHA], stockOf(100));
    distributeOk(desk, BILAL, "2026-11-20");
    distributeOk(desk, AYESHA, "2026-12-05");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.stockUsed).toEqual(smallPackage());
  });

  it("R24-d: zero-distribution month returns every stock item at 0", () => {
    const desk = makeDesk([AYESHA], stockOf(100));

    const report = desk.getMonthlyReport("2026-10");

    expect(report.stockUsed).toEqual({
      flour: 0,
      rice: 0,
      sugar: 0,
      oil: 0,
      daal: 0,
    });
  });

  it("R24-e: stock used respects the December/January year boundary", () => {
    const desk = makeDesk([AYESHA, SARA], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-31");
    distributeOk(desk, SARA, "2027-01-01");

    const january = desk.getMonthlyReport("2027-01");
    const december = desk.getMonthlyReport("2026-12");

    expect(january.stockUsed).toEqual(largePackage());
    expect(december.stockUsed).toEqual(smallPackage());
  });
});

describe("R25: eligible families not served", () => {
  it("R25-a: eligible unserved family is in the not-served list", () => {
    const desk = makeDesk([BILAL], stockOf(100));

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([BILAL.cnic]);
    expect(report.notServed.map(maskCnic)).toEqual(["42101-*******-3"]);
  });

  it("R25-b: eligible served family is not in the not-served list", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([BILAL.cnic]);
  });

  it("R25-c: review and not-eligible families are excluded from the not-served list", () => {
    const desk = makeDesk([NADIA, SANA, AYESHA], stockOf(100));

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([AYESHA.cnic]);
    expect(report.notServed).not.toContain(NADIA.cnic);
    expect(report.notServed).not.toContain(SANA.cnic);
  });

  it("R25-d: family served only in another month is not served in the selected month", () => {
    const desk = makeDesk([BILAL], stockOf(100));
    distributeOk(desk, BILAL, "2026-11-20");

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([BILAL.cnic]);
    expect(desk.getMonthlyReport("2026-11").notServed).toEqual([]);
  });

  it("R25-e: zero-distribution month lists all eligible families as not served", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));

    const report = desk.getMonthlyReport("2026-10");

    expect(report.notServed).toEqual([AYESHA.cnic, SARA.cnic, BILAL.cnic]);
  });

  it("R25-e/empty: desk with no eligible families returns an empty not-served list", () => {
    const desk = makeDesk([NADIA, SANA], stockOf(100));

    const report = desk.getMonthlyReport("2026-10");

    expect(report.notServed).toEqual([]);
  });

  it("R25-f: not-served list preserves registration order", () => {
    const desk = makeDesk([BILAL, FARAH], stockOf(100));

    const report = desk.getMonthlyReport("2026-12");

    expect(report.notServed).toEqual([BILAL.cnic, FARAH.cnic]);
  });

  it("R25-h: not-served list respects the December/January year boundary", () => {
    const desk = makeDesk([BILAL], stockOf(100));
    distributeOk(desk, BILAL, "2026-12-31");

    expect(desk.getMonthlyReport("2027-01").notServed).toEqual([BILAL.cnic]);
    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([]);
  });
});

describe("R26: download CSV", () => {
  it("R26-a: CSV filename is `ration-report-YYYY-MM.csv`", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const csv = buildCsv(desk, "2026-12");

    expect(csv.filename).toBe("ration-report-2026-12.csv");
  });

  it("R26-b: CSV rows match the proposed structure in fixed order", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const csv = buildCsv(desk, "2026-12");

    expect(csvLines(csv.content)).toEqual([
      "section,label,value,unit,name,masked_cnic",
      "report,Month,2026-12,,,",
      "summary,Total families served,2,,,",
      "area,Naya Nazimabad,0,,,",
      "area,Orangi,1,,,",
      "area,Korangi,1,,,",
      "area,Lyari,0,,,",
      "area,Malir,0,,,",
      "stock_used,Flour,30,kg,,",
      "stock_used,Rice,15,kg,,",
      "stock_used,Sugar,6,kg,,",
      "stock_used,Oil,6,litres,,",
      "stock_used,Daal,6,kg,,",
      'not_served,,,,"Bilal Ahmed",42101-*******-3',
    ]);
  });

  it("R26-c: CSV has name and masked CNIC but no full CNIC, phone or income", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const csv = buildCsv(desk, "2026-12");

    expect(csv.content).toContain('not_served,,,,"Bilal Ahmed",42101-*******-3');
    for (const family of [AYESHA, SARA, BILAL]) {
      expect(csv.content).not.toContain(family.cnic);
      expect(csv.content).not.toContain(family.phone);
      expect(csv.content).not.toContain(String(family.income));
    }
  });

  it("R26-d: zero-distribution month CSV still has all zero rows and not-served rows", () => {
    const desk = makeDesk([BILAL], stockOf(100));

    const csv = buildCsv(desk, "2026-10");

    expect(csv.content.trim().length).toBeGreaterThan(0);
    expect(csvLines(csv.content)).toEqual([
      "section,label,value,unit,name,masked_cnic",
      "report,Month,2026-10,,,",
      "summary,Total families served,0,,,",
      "area,Naya Nazimabad,0,,,",
      "area,Orangi,0,,,",
      "area,Korangi,0,,,",
      "area,Lyari,0,,,",
      "area,Malir,0,,,",
      "stock_used,Flour,0,kg,,",
      "stock_used,Rice,0,kg,,",
      "stock_used,Sugar,0,kg,,",
      "stock_used,Oil,0,litres,,",
      "stock_used,Daal,0,kg,,",
      'not_served,,,,"Bilal Ahmed",42101-*******-3',
    ]);
  });

  it("R26-e: changing month changes filename and excludes the prior month's data", () => {
    const desk = makeDesk([AYESHA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, BILAL, "2026-11-20");

    const decemberCsv = buildCsv(desk, "2026-12");
    const novemberCsv = buildCsv(desk, "2026-11");

    expect(decemberCsv.filename).toBe("ration-report-2026-12.csv");
    expect(decemberCsv.content).toContain("report,Month,2026-12,,,");
    expect(decemberCsv.content).toContain("summary,Total families served,1,,,");
    expect(decemberCsv.content).toContain("area,Orangi,1,,,");
    expect(decemberCsv.content).toContain("area,Lyari,0,,,");
    expect(decemberCsv.content).toContain('not_served,,,,"Bilal Ahmed",42101-*******-3');
    expect(decemberCsv.content).not.toContain("not_served,,,,\"Ayesha Bibi\"");

    expect(novemberCsv.filename).toBe("ration-report-2026-11.csv");
    expect(novemberCsv.content).toContain("report,Month,2026-11,,,");
    expect(novemberCsv.content).toContain("summary,Total families served,1,,,");
    expect(novemberCsv.content).toContain("area,Lyari,1,,,");
    expect(novemberCsv.content).toContain("area,Orangi,0,,,");
    expect(novemberCsv.content).toContain('not_served,,,,"Ayesha Bibi",42101-*******-1');
    expect(novemberCsv.content).not.toContain('not_served,,,,"Bilal Ahmed"');
  });

  it("R26-f: CSV quotes names containing a comma and double quote correctly", () => {
    const desk = makeDesk([QUOTED_NAME_FAMILY], stockOf(100));

    const csv = buildCsv(desk, "2026-10");

    expect(csv.content).toContain(
      'not_served,,,,"Ayesha ""Bibi"", Jr",42101-*******-7',
    );
  });
});

describe("Feature 4 guards", () => {
  it("Guard: invalid or missing report month returns a safe zero report without throwing", () => {
    const desk = makeDesk([AYESHA], stockOf(100));
    const expectedZeroReport: MonthlyReport = {
      familiesServed: 0,
      byArea: zeroAreas(),
      stockUsed: zeroStock(),
      notServed: [],
    };

    for (const badMonth of [
      "",
      "2026-00",
      "2026-13",
      "2026-1",
      "2026-12-01",
      "abcd-ef",
      "2026-12 ",
    ]) {
      let report: MonthlyReport | undefined;
      expect(() => {
        report = desk.getMonthlyReport(badMonth);
      }).not.toThrow();
      expect(report).toEqual(expectedZeroReport);
    }
  });

  it("Guard: viewing report and building CSV does not mutate desk data", () => {
    const desk = makeDesk([AYESHA, SARA, BILAL], stockOf(100));
    distributeOk(desk, AYESHA, "2026-12-05");
    distributeOk(desk, SARA, "2026-12-06");

    const before = snapshot(desk);
    const report = desk.getMonthlyReport("2026-12");
    const helper = maybeCsvHelper();
    if (helper) {
      helper("2026-12", report, (cnic) => desk.getFamily(cnic));
    }
    desk.getMonthlyReport("2026-11");

    expect(snapshot(desk)).toBe(before);
  });
});
