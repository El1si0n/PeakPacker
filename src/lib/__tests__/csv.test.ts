import { describe, expect, it } from "vitest";
import { exportInventoryToCsv, parseInventoryCsv } from "../csv";
import type { Item } from "../../types";

describe("csv import / export", () => {
  it("exporte et réimporte fidèlement l'inventaire avec devise et guillemets", () => {
    const items: Item[] = [
      {
        id: "1",
        name: 'Popote Titane 750ml "UL"',
        category: "Cuisine",
        brand: "TOAKS",
        weight: 103,
        price: 45.5,
        currency: "$",
        quantity: 2,
        url: "https://www.toaksoutdoor.com/",
        notes: "Légère, solide",
      },
    ];

    const csv = exportInventoryToCsv(items);
    const parsed = parseInventoryCsv(csv, "€");

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toMatchObject({
      name: 'Popote Titane 750ml "UL"',
      category: "Cuisine",
      brand: "TOAKS",
      weight: 103,
      price: 45.5,
      currency: "$",
      quantity: 2,
      url: "https://www.toaksoutdoor.com/",
      notes: "Légère, solide",
    });
  });

  it("gère le format Excel français (point-virgule, virgule décimale, en-têtes FR) et ignore les colonnes parasites", () => {
    const frenchCsv = [
      "id;Nom;Catégorie;Marque;Poids;Prix;Quantité;ColonneInconnue;url",
      "uuid-ignore;Tente MT900;Abri;Decathlon;1320,5;199,99;1;pirate;javascript:alert(1)",
      "uuid-ignore-2;Objet Mystère;CatInvalide;;0;0;1;;https://example.com",
    ].join("\r\n");

    const parsed = parseInventoryCsv(frenchCsv, "CHF");
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      name: "Tente MT900",
      category: "Abri",
      brand: "Decathlon",
      weight: 1320.5,
      price: 199.99,
      currency: "CHF",
      quantity: 1,
      url: undefined,
    });
    expect(parsed[1]?.category).toBe("Autre");
    expect(parsed[1]?.weight).toBe(0);
  });

  it("neutralise les injections de formules tableur à l'export", () => {
    const items: Item[] = [
      {
        id: "1",
        name: "=CMD|' /C calc'!A0",
        category: "Autre",
        weight: 10,
        quantity: 1,
      },
    ];
    const csv = exportInventoryToCsv(items);
    expect(csv).toContain("'=CMD");
  });
});
