import { describe, expect, it } from "vitest";
import { parseSharedPackItems } from "../sharedPackSchema";

describe("parseSharedPackItems", () => {
  it("normalizes valid pack items and legacy categories", () => {
    const raw = [
      {
        id: "pi-1",
        item: {
          id: "inv-1",
          name: " Tente Hubba NX ",
          category: "shelter",
          brand: "MSR",
          weight: 1540,
        },
        isConsumable: false,
        isWorn: false,
        quantity: 1,
      },
    ];

    const items = parseSharedPackItems(raw);
    expect(items).toHaveLength(1);
    expect(items[0]?.item.name).toBe("Tente Hubba NX");
    expect(items[0]?.item.category).toBe("Abri");
    expect(items[0]?.item.weight).toBe(1540);
  });

  it("filters out malformed entries and handles non-array JSONB gracefully", () => {
    expect(parseSharedPackItems(null)).toEqual([]);
    expect(parseSharedPackItems({ bad: true })).toEqual([]);

    const mixed = [
      { id: "bad-1", item: null },
      { id: "bad-2", item: { name: "   " } },
      {
        id: "ok-1",
        item: { id: "i-2", name: "Filtre Sawyer", weight: -20 },
        quantity: 0,
      },
    ];

    const parsed = parseSharedPackItems(mixed);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.item.name).toBe("Filtre Sawyer");
    expect(parsed[0]?.item.weight).toBe(0);
    expect(parsed[0]?.quantity).toBe(1);
  });
});
