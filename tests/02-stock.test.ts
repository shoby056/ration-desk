import { describe, expect, it } from "vitest";
import {
  ITEM_UNITS,
  ITEMS,
  createRationDesk,
  getPackage,
  type Item,
  type RationDesk,
} from "@/lib/ration-desk";

// Feature 2: Stock. One test per automated acceptance criterion in specs/02-stock/spec.md.
// R12-g is a manual hand check on the page (see plan.md), so it has no test here.

const newDesk = (): RationDesk => createRationDesk();

/** A full copy of the saved desk data, used to prove a refusal changed nothing. */
const snapshot = (desk: RationDesk): string => JSON.stringify(desk.getData());

const errorOf = (result: { ok: boolean; error?: string }): string =>
  result.ok ? "" : (result.error ?? "");

const emptyStock: Record<Item, number> = {
  flour: 0,
  rice: 0,
  sugar: 0,
  oil: 0,
  daal: 0,
};

const smallPackage: Record<Item, number> = {
  flour: 10,
  rice: 5,
  sugar: 2,
  oil: 2,
  daal: 2,
};

const largePackage: Record<Item, number> = {
  flour: 20,
  rice: 10,
  sugar: 4,
  oil: 4,
  daal: 4,
};

/** Builds a desk with valid stock added; items not overridden get 11 (above the low limit). */
const stockWith = (overrides: Partial<Record<Item, number>> = {}): RationDesk => {
  const desk = newDesk();
  for (const item of ITEMS) {
    const quantity = overrides[item] ?? 11;
    if (quantity === 0) continue;
    const result = desk.addStock(item, quantity);
    if (!result.ok) {
      throw new Error(`Could not seed ${item}: ${result.error}`);
    }
  }
  return desk;
};

describe("R11: the five stock items, units and starting stock", () => {
  it("R11-a: a new desk has flour, rice, sugar, oil and daal all at 0", () => {
    const desk = newDesk();
    expect(desk.getStock()).toEqual(emptyStock);
  });

  it("R11-b: units are kg for flour, rice, sugar and daal and litres for oil", () => {
    expect(ITEM_UNITS).toEqual({
      flour: "kg",
      rice: "kg",
      sugar: "kg",
      oil: "litres",
      daal: "kg",
    });
  });
});

describe("R12: adding stock and refusing bad items or quantities", () => {
  it("R12-a: adding 1 kg of flour to 0 gives flour 1 and leaves the other four at 0", () => {
    const desk = newDesk();
    const result = desk.addStock("flour", 1);
    expect(result.ok).toBe(true);
    expect(desk.getStock()).toEqual({ ...emptyStock, flour: 1 });
  });

  it("R12-b: adding 10 kg of flour to 5 gives 15", () => {
    const desk = newDesk();
    expect(desk.addStock("flour", 5).ok).toBe(true);
    const result = desk.addStock("flour", 10);
    expect(result.ok).toBe(true);
    expect(desk.getStock()).toEqual({ ...emptyStock, flour: 15 });
  });

  it("R12-c: adding quantity 0 is refused and the whole desk is unchanged", () => {
    const desk = newDesk();
    const before = snapshot(desk);
    const result = desk.addStock("rice", 0);
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toMatch(/quantity|whole number|above 0/);
    expect(snapshot(desk)).toBe(before);
    expect(desk.getStock()).toEqual(emptyStock);
  });

  it("R12-d: adding quantity -5 is refused and the whole desk is unchanged", () => {
    const desk = newDesk();
    const before = snapshot(desk);
    const result = desk.addStock("rice", -5);
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toMatch(/quantity|whole number|above 0/);
    expect(snapshot(desk)).toBe(before);
    expect(desk.getStock()).toEqual(emptyStock);
  });

  it("R12-e: adding quantity 2.5 is refused and the whole desk is unchanged", () => {
    const desk = newDesk();
    const before = snapshot(desk);
    const result = desk.addStock("rice", 2.5);
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toMatch(/quantity|whole number|above 0/);
    expect(snapshot(desk)).toBe(before);
    expect(desk.getStock()).toEqual(emptyStock);
  });

  it("R12-f: adding unknown item wheat is refused and all stock stays 0", () => {
    const desk = newDesk();
    const before = snapshot(desk);
    const result = desk.addStock("wheat", 5);
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toMatch(/flour|rice|sugar|oil|daal/);
    expect(snapshot(desk)).toBe(before);
    expect(desk.getStock()).toEqual(emptyStock);
  });
});

describe("R13: Small and Large ration packages", () => {
  it("R13-a: getPackage(1) is Small with flour 10, rice 5, sugar 2, oil 2, daal 2", () => {
    expect(getPackage(1)).toEqual({ name: "Small", items: smallPackage });
  });

  it("R13-b: getPackage(4) is Small at the upper limit with the same Small quantities", () => {
    expect(getPackage(4)).toEqual({ name: "Small", items: smallPackage });
  });

  it("R13-c: getPackage(5) is Large at the lower limit with flour 20, rice 10, sugar 4, oil 4, daal 4", () => {
    expect(getPackage(5)).toEqual({ name: "Large", items: largePackage });
  });
});

describe("R14: low-stock warnings at the threshold of 10", () => {
  it("R14-a: stock exactly 10 is in getLowStockItems", () => {
    const desk = stockWith({ flour: 10 });
    expect(desk.getLowStockItems()).toEqual(["flour"]);
  });

  it("R14-b: stock 11 is not in getLowStockItems", () => {
    const desk = stockWith({ flour: 11 });
    expect(desk.getLowStockItems()).not.toContain("flour");
    expect(desk.getLowStockItems()).toEqual([]);
  });

  it("R14-c: stock 9 is in getLowStockItems", () => {
    const desk = stockWith({ flour: 9 });
    expect(desk.getLowStockItems()).toEqual(["flour"]);
  });

  it("R14-d: stock 0 is in getLowStockItems", () => {
    const fresh = newDesk();
    expect(fresh.getLowStockItems()).toEqual(["flour", "rice", "sugar", "oil", "daal"]);

    const desk = stockWith({ flour: 0 });
    expect(desk.getStock().flour).toBe(0);
    expect(desk.getLowStockItems()).toEqual(["flour"]);
  });

  it("R14-e: all five items above 10 give an empty low-stock list", () => {
    const desk = stockWith({ flour: 11, rice: 11, sugar: 11, oil: 11, daal: 11 });
    expect(desk.getLowStockItems()).toEqual([]);
  });

  it("R14-f: flour 10 and rice 11 gives only flour as low", () => {
    const desk = stockWith({ flour: 10, rice: 11, sugar: 11, oil: 11, daal: 11 });
    expect(desk.getLowStockItems()).toEqual(["flour"]);
    expect(desk.getLowStockItems()).not.toContain("rice");
  });
});

describe("R15: stock never goes below 0 and refused changes save nothing", () => {
  it("R15-a: a new desk has no negative stock value", () => {
    const stock = newDesk().getStock();
    expect(Object.values(stock).every((quantity) => quantity >= 0)).toBe(true);
    expect(stock).toEqual(emptyStock);
  });

  it("R15-b: refused additions leave every stock value exactly the same and none below 0", () => {
    const desk = newDesk();
    const seeds: [Item, number][] = [
      ["flour", 20],
      ["rice", 11],
      ["sugar", 3],
      ["oil", 15],
      ["daal", 12],
    ];
    for (const [item, quantity] of seeds) {
      expect(desk.addStock(item, quantity).ok).toBe(true);
    }

    const before = snapshot(desk);
    const beforeStock = desk.getStock();
    const refusals: [string, number][] = [
      ["rice", 0],
      ["flour", -5],
      ["sugar", 2.5],
      ["wheat", 5],
    ];

    for (const [item, quantity] of refusals) {
      const result = desk.addStock(item, quantity);
      expect(result.ok).toBe(false);
      expect(errorOf(result).trim()).not.toBe("");
      expect(snapshot(desk)).toBe(before);
      expect(desk.getStock()).toEqual(beforeStock);
      expect(Object.values(desk.getStock()).every((value) => value >= 0)).toBe(true);
    }
  });

  it("R15 guard: restored negative or fractional saved stock falls back to 0", () => {
    const desk = createRationDesk({
      stock: { flour: -5, rice: 2.5, sugar: 0, oil: 7, daal: 12 },
    });
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 7, daal: 12 });
  });
});
