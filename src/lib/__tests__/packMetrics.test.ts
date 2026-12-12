import { describe, expect, it } from "vitest";
import {
  calculateCategoryBreakdown,
  calculatePackMetrics,
  formatWeight,
  matchesItemSearch,
  normalizeCategory,
  sanitizeExternalUrl,
} from "../packMetrics";
import type { PackItem } from "../../types";

const samplePack: PackItem[] = [
  {
    id: "1",
    item: { id: "i1", name: "X-Mid 2", brand: "Durston", category: "Abri", weight: 1005, quantity: 1 },
    isConsumable: false,
    isWorn: false,
    quantity: 1,
  },
  {
    id: "2",
    item: { id: "i2", name: "Eau 2L", brand: "Hydrapak", category: "Hydratation", weight: 1000, quantity: 1 },
    isConsumable: true,
    isWorn: false,
    quantity: 2,
  },
  {
    id: "3",
    item: { id: "i3", name: "Bâtons Carbon Z", brand: "Black Diamond", category: "Accessoires", weight: 280, quantity: 1 },
    isConsumable: false,
    isWorn: true,
    quantity: 1,
  },
];

describe("packMetrics", () => {
  it("calcule exactement Poids de base, Consommables, Porté sur soi et Total sur le dos", () => {
    const res = calculatePackMetrics(samplePack);
    expect(res.base).toBe(1005);
    expect(res.consumable).toBe(2000);
    expect(res.worn).toBe(280);
    expect(res.totalOnBack).toBe(3005);
    expect(res.skinOutTotal).toBe(3285);
  });

  it("ignore proprement les entrées partielles ou à poids nul sans NaN", () => {
    const res = calculatePackMetrics([{ id: "x", quantity: 2 }]);
    expect(res.base).toBe(0);
    expect(res.totalOnBack).toBe(0);
  });

  it("exclut les équipements portés sur soi de la répartition sur le dos", () => {
    const slices = calculateCategoryBreakdown(samplePack, false);
    expect(slices).toEqual([
      { name: "Hydratation", value: 2000 },
      { name: "Abri", value: 1005 },
    ]);
  });

  it("formate les grammes et kilogrammes proprement", () => {
    expect(formatWeight(0)).toBe("0 g");
    expect(formatWeight(795)).toBe("795 g");
    expect(formatWeight(1450)).toBe("1.45 kg");
  });

  it("filtre sur le nom, la marque, les notes et la catégorie", () => {
    const item = {
      name: "Hubba Hubba NX",
      brand: "MSR",
      category: "Abri" as const,
      notes: "Arceau réparé en 2025",
    };
    expect(matchesItemSearch(item, "msr")).toBe(true);
    expect(matchesItemSearch(item, "arceau")).toBe(true);
    expect(matchesItemSearch(item, "abri")).toBe(true);
    expect(matchesItemSearch(item, "jetboil")).toBe(false);
  });

  it("bloque les URLs javascript: malveillantes et conserve https://", () => {
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeUndefined();
    expect(sanitizeExternalUrl("data:text/html,test")).toBeUndefined();
    expect(sanitizeExternalUrl("https://www.decathlon.fr/p/tente")).toBe(
      "https://www.decathlon.fr/p/tente"
    );
  });

  it("normalise les catégories inconnues vers Autre", () => {
    expect(normalizeCategory("couchage")).toBe("Couchage");
    expect(normalizeCategory("Catégorie Inexistante")).toBe("Autre");
  });
});
