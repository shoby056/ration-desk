import { describe, expect, it } from "vitest";
import {
  createRationDesk,
  maskCnic,
  type FamilyInput,
  type RationDesk,
} from "@/lib/ration-desk";

// Feature 1: Families. One test per acceptance criterion in specs/01-families/spec.md.
// R9-e is a manual hand check on the page (see plan.md), so it has no test here.

/** A family that passes every rule. Each test changes only what it needs. */
const validFamily = (overrides: Partial<FamilyInput> = {}): FamilyInput => ({
  name: "Ayesha Bibi",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 20000,
  ...overrides,
});

const newDesk = (): RationDesk => createRationDesk();

/** How many families the desk has saved. */
const familyCount = (desk: RationDesk): number => {
  const data = desk.getData() as { families?: unknown[] } | undefined;
  return Array.isArray(data?.families) ? data.families.length : 0;
};

const errorOf = (result: { ok: boolean; error?: string }): string =>
  result.ok ? "" : (result.error ?? "");

describe("R1: the name of the head of the family", () => {
  it("R1-a: saves a family with a valid name", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ name: "Ayesha Bibi" }));
    expect(result.ok).toBe(true);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ayesha Bibi");
    expect(familyCount(desk)).toBe(1);
  });

  it("R1-b: refuses an empty name and saves nothing", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ name: "" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("name");
    expect(familyCount(desk)).toBe(before);
  });

  it("R1-c: refuses a name of three spaces", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ name: "   " }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("name");
    expect(familyCount(desk)).toBe(before);
  });

  it("R1-d: trims outer spaces from the name", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ name: "  Ayesha Bibi  " }));
    expect(result.ok).toBe(true);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ayesha Bibi");
  });

  it("R1-e: accepts a one-letter name", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ name: "A" }));
    expect(result.ok).toBe(true);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("A");
  });

  it("R1-f: accepts digits and punctuation in the name", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ name: "Ayesha 2/B" }));
    expect(result.ok).toBe(true);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ayesha 2/B");
  });

  it("R1-g: keeps double spaces inside the name", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ name: "Ayesha  Bibi" }));
    expect(result.ok).toBe(true);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ayesha  Bibi");
  });
});

describe("R2: the CNIC format", () => {
  it("R2-a: accepts CNIC 42101-1234567-1", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ cnic: "42101-1234567-1" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R2-b: refuses a CNIC without dashes", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "4210112345671" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("cnic");
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-c: refuses a 4-digit first group", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "4210-1234567-1" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-d: refuses a 6-digit middle group", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "42101-123456-1" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-e: refuses a 2-digit last group", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "42101-1234567-12" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-f: refuses a letter in the last group", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "42101-1234567-A" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-g: refuses a leading space in the CNIC", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: " 42101-1234567-1" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-h: refuses a trailing space in the CNIC", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "42101-1234567-1 " }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R2-i: says Invalid CNIC format. and does not echo the value", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "4210112345671" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result)).toContain("Invalid CNIC format.");
    expect(errorOf(result)).not.toContain("4210112345671");
    expect(familyCount(desk)).toBe(before);
  });
});

describe("R3: the phone format", () => {
  it("R3-a: accepts phone 03001234567", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ phone: "03001234567" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R3-b: refuses a 10-digit phone", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "0300123456" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("phone");
    expect(familyCount(desk)).toBe(before);
  });

  it("R3-c: refuses a 12-digit phone", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "030012345678" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R3-d: refuses a phone not starting with 03", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "04001234567" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R3-e: refuses dashes in the phone", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "0300-1234567" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R3-f: refuses spaces in the phone", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "0300 1234567" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R3-g: refuses a letter in the phone", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "0300123456a" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });
});

describe("R4: the area", () => {
  it("R4-a: accepts Orangi", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ area: "Orangi" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R4-b: refuses lowercase orangi", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ area: "orangi" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("area");
    expect(familyCount(desk)).toBe(before);
  });

  it("R4-c: refuses ORANGI", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ area: "ORANGI" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R4-d: refuses Saddar", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ area: "Saddar" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R4-e: accepts Naya Nazimabad", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ area: "Naya Nazimabad" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R4-f: refuses a leading space in the area", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ area: " Orangi" }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R4-g: accepts Korangi", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ area: "Korangi" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R4-h: accepts Lyari", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ area: "Lyari" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R4-i: accepts Malir", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ area: "Malir" }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });
});

describe("R5: family members", () => {
  it("R5-a: accepts 1 member", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 8000 }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R5-b: accepts 20 members", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 20, income: 160000 }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R5-c: refuses 0 members", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ members: 0 }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("member");
    expect(familyCount(desk)).toBe(before);
  });

  it("R5-d: refuses 21 members", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ members: 21 }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R5-e: refuses 2.5 members", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ members: 2.5 }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });
});

describe("R6: monthly income", () => {
  it("R6-a: accepts income 0 with 1 member", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 0 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("eligible");
    expect(familyCount(desk)).toBe(1);
  });

  it("R6-b: refuses income -1", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ income: -1 }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("income");
    expect(familyCount(desk)).toBe(before);
  });

  it("R6-c: refuses income 1500.5", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ income: 1500.5 }));
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
  });

  it("R6-d: accepts income 1500", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 1500 }));
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(1);
  });

  it("R6-e: accepts 10,000,000 with 1 member as not eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 10000000 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("not_eligible");
    expect(familyCount(desk)).toBe(1);
  });

  it("R6-f: accepts 20 members with 0 income as eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 20, income: 0 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("eligible");
    expect(familyCount(desk)).toBe(1);
  });
});

describe("R7: no duplicate CNIC", () => {
  it("R7-a: refuses a duplicate CNIC and keeps 1 family", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily());
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
    expect(familyCount(desk)).toBe(1);
  });

  it("R7-b: accepts a CNIC that differs in the last digit", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily({ cnic: "42101-1234567-1" })).ok).toBe(true);
    const result = desk.registerFamily(
      validFamily({ cnic: "42101-1234567-2", name: "Bilal Ahmed" }),
    );
    expect(result.ok).toBe(true);
    expect(familyCount(desk)).toBe(2);
  });

  it("R7-c: refuses a duplicate even with a new name and phone", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = familyCount(desk);
    const result = desk.registerFamily(
      validFamily({ name: "Bilal Ahmed", phone: "03211234567" }),
    );
    expect(result.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
    expect(desk.getFamily("42101-1234567-1")?.name).toBe("Ayesha Bibi");
    expect(desk.getFamily("42101-1234567-1")?.phone).toBe("03001234567");
  });

  it("R7-d: gives only the format error for a badly formatted saved CNIC", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ cnic: "4210112345671" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result)).toContain("Invalid CNIC format.");
    expect(errorOf(result)).not.toContain("*******");
    expect(familyCount(desk)).toBe(before);
  });
});

describe("R8: status from income per person", () => {
  it("R8-a: 8,000 with 1 member is eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 8000 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("eligible");
  });

  it("R8-b: 7,999 with 1 member is eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 7999 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("eligible");
  });

  it("R8-c: 8,001 with 1 member is review", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 8001 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("review");
  });

  it("R8-d: 12,000 with 1 member is review", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 12000 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("review");
  });

  it("R8-e: 11,999 with 1 member is review", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 11999 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("review");
  });

  it("R8-f: 12,001 with 1 member is not eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 1, income: 12001 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("not_eligible");
  });

  it("R8-g: 16,001 with 2 members is review (8,000.50 kept)", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 2, income: 16001 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("review");
  });

  it("R8-h: 24,001 with 2 members is not eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 2, income: 24001 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("not_eligible");
  });

  it("R8-i: 160,000 with 20 members is eligible", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 20, income: 160000 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("eligible");
  });

  it("R8-j: 160,001 with 20 members is review", () => {
    const desk = newDesk();
    const result = desk.registerFamily(validFamily({ members: 20, income: 160001 }));
    expect(result.ok).toBe(true);
    expect(result.ok && result.status).toBe("review");
  });
});

describe("R9: the CNIC is never shown in full", () => {
  it("R9-a: masks 42101-1234567-1 as 42101-*******-1", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });

  it("R9-b: masks two CNICs that differ in the last digit", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
    expect(maskCnic("42101-1234567-2")).toBe("42101-*******-2");
  });

  it("R9-c: shows no full CNIC in a list of 3 families", () => {
    const desk = newDesk();
    const cnics = ["42101-1234567-1", "42101-1234567-2", "42101-1234567-3"];
    cnics.forEach((cnic) => {
      expect(desk.registerFamily(validFamily({ cnic })).ok).toBe(true);
    });
    const data = desk.getData() as { families: { cnic: string }[] };
    expect(familyCount(desk)).toBe(3);
    const shown = data.families.map((family) => maskCnic(family.cnic));
    expect(shown).toEqual([
      "42101-*******-1",
      "42101-*******-2",
      "42101-*******-3",
    ]);
    shown.forEach((value, index) => {
      expect(value).not.toBe(cnics[index]);
    });
  });

  it("R9-d: the duplicate error uses the masked CNIC", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const result = desk.registerFamily(validFamily());
    expect(result.ok).toBe(false);
    expect(errorOf(result)).toContain("42101-*******-1");
    expect(errorOf(result)).not.toContain("42101-1234567-1");
  });
});

describe("R10: every error, nothing saved", () => {
  it("R10-a: a bad phone gives a phone error and saves nothing", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "12345" }));
    expect(result.ok).toBe(false);
    expect(errorOf(result).toLowerCase()).toContain("phone");
    expect(familyCount(desk)).toBe(before);
  });

  it("R10-b: a bad area and bad members give two error lines", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(
      validFamily({ area: "Saddar", members: 21 }),
    );
    expect(result.ok).toBe(false);
    const lines = errorOf(result).split("\n");
    expect(lines).toHaveLength(2);
    expect(errorOf(result).toLowerCase()).toContain("area");
    expect(errorOf(result).toLowerCase()).toContain("member");
    expect(familyCount(desk)).toBe(before);
  });

  it("R10-c: six bad fields give six error lines and save nothing", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const result = desk.registerFamily(
      validFamily({
        name: "",
        cnic: "4210112345671",
        phone: "12345",
        area: "Saddar",
        members: 0,
        income: -1,
      }),
    );
    expect(result.ok).toBe(false);
    const lines = errorOf(result).split("\n");
    expect(lines).toHaveLength(6);
    const text = errorOf(result).toLowerCase();
    expect(text).toContain("name");
    expect(text).toContain("cnic");
    expect(text).toContain("phone");
    expect(text).toContain("area");
    expect(text).toContain("member");
    expect(text).toContain("income");
    expect(familyCount(desk)).toBe(before);
  });

  it("R10-d: a corrected retry saves once and raises the count by 1", () => {
    const desk = newDesk();
    const before = familyCount(desk);
    const refused = desk.registerFamily(validFamily({ phone: "12345" }));
    expect(refused.ok).toBe(false);
    expect(familyCount(desk)).toBe(before);
    const saved = desk.registerFamily(validFamily({ phone: "03001234567" }));
    expect(saved.ok).toBe(true);
    expect(familyCount(desk)).toBe(before + 1);
  });

  it("R10-e: a duplicate plus a bad phone gives two error lines", () => {
    const desk = newDesk();
    expect(desk.registerFamily(validFamily()).ok).toBe(true);
    const before = familyCount(desk);
    const result = desk.registerFamily(validFamily({ phone: "12345" }));
    expect(result.ok).toBe(false);
    const lines = errorOf(result).split("\n");
    expect(lines).toHaveLength(2);
    expect(errorOf(result)).toContain("*******");
    expect(errorOf(result).toLowerCase()).toContain("phone");
    expect(familyCount(desk)).toBe(before);
  });
});
