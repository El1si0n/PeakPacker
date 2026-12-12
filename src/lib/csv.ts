import { z } from "zod";
import type { Item, ItemDraft } from "../types";
import { normalizeCategory, sanitizeExternalUrl } from "./packMetrics";

const CSV_EXPORT_HEADERS = [
  "name",
  "category",
  "brand",
  "weight",
  "price",
  "currency",
  "quantity",
  "url",
  "image_url",
  "notes",
] as const;

const HEADER_ALIASES: Record<string, (typeof CSV_EXPORT_HEADERS)[number]> = {
  name: "name",
  nom: "name",
  produit: "name",
  category: "category",
  categorie: "category",
  "catégorie": "category",
  brand: "brand",
  marque: "brand",
  weight: "weight",
  poids: "weight",
  price: "price",
  prix: "price",
  currency: "currency",
  devise: "currency",
  quantity: "quantity",
  quantite: "quantity",
  "quantité": "quantity",
  qty: "quantity",
  url: "url",
  lien: "url",
  image_url: "image_url",
  image: "image_url",
  notes: "notes",
  description: "notes",
};

const CsvItemSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().optional(),
  brand: z.string().trim().optional(),
  weight: z.number().min(0).default(0),
  price: z.number().min(0).default(0),
  currency: z.string().trim().min(1).max(5).default("€"),
  quantity: z.number().int().min(1).default(1),
  url: z.string().optional(),
  image_url: z.string().optional(),
  notes: z.string().trim().optional(),
});

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  // Protection contre l'injection de formules Excel (=, +, -, @)
  const safeStr = /^[=+\-@]/.test(str) ? `'${str}` : str;
  const escaped = safeStr.replace(/"/g, '""');
  if (/[",\n\r;]/.test(escaped)) {
    return `"${escaped}"`;
  }
  return escaped;
}

export function exportInventoryToCsv(items: ReadonlyArray<Item>): string {
  const headerLine = CSV_EXPORT_HEADERS.join(",");
  const lines = items.map((item) =>
    CSV_EXPORT_HEADERS.map((header) => escapeCsvCell(item[header])).join(",")
  );
  return [headerLine, ...lines].join("\n");
}

function splitCsvRow(row: string, separator: "," | ";"): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let j = 0; j < row.length; j++) {
    const char = row[j];
    if (char === '"' && row[j + 1] === '"') {
      current += '"';
      j++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === separator && !inQuotes) {
      cols.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cols.push(current);
  return cols;
}

function parseFlexibleNumber(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/\s+/g, "").replace(",", ".");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function parseInventoryCsv(rawText: string, defaultCurrency = "€"): ItemDraft[] {
  const text = rawText.replace(/^\uFEFF/, "");
  const rows = text.split(/\r?\n/).filter((r) => r.trim().length > 0);
  const firstRow = rows[0];
  if (!firstRow || rows.length < 2) {
    throw new Error("Fichier CSV vide ou sans lignes de données.");
  }

  const commaCols = splitCsvRow(firstRow, ",");
  const semiCols = splitCsvRow(firstRow, ";");
  const separator: "," | ";" = semiCols.length > commaCols.length ? ";" : ",";

  const rawHeaders = splitCsvRow(firstRow, separator).map((h) =>
    h.trim().replace(/^"|"$/g, "").toLowerCase()
  );

  const validItems: ItemDraft[] = [];

  for (let i = 1; i < rows.length; i++) {
    const currentRow = rows[i];
    if (!currentRow) continue;
    const cols = splitCsvRow(currentRow, separator);
    const rawRecord: Record<string, string> = {};

    rawHeaders.forEach((h, idx) => {
      const mappedKey = HEADER_ALIASES[h];
      const cell = cols[idx];
      if (mappedKey && cell !== undefined) {
        rawRecord[mappedKey] = cell.trim();
      }
    });

    const candidate = CsvItemSchema.safeParse({
      name: rawRecord.name ?? "",
      category: rawRecord.category,
      brand: rawRecord.brand,
      weight: parseFlexibleNumber(rawRecord.weight, 0),
      price: parseFlexibleNumber(rawRecord.price, 0),
      currency: rawRecord.currency || defaultCurrency,
      quantity: Math.max(1, Math.round(parseFlexibleNumber(rawRecord.quantity, 1))),
      url: rawRecord.url,
      image_url: rawRecord.image_url,
      notes: rawRecord.notes,
    });

    if (candidate.success) {
      validItems.push({
        name: candidate.data.name,
        category: normalizeCategory(candidate.data.category),
        brand: candidate.data.brand || undefined,
        weight: candidate.data.weight,
        price: candidate.data.price,
        currency: candidate.data.currency,
        quantity: candidate.data.quantity,
        url: sanitizeExternalUrl(candidate.data.url),
        image_url: sanitizeExternalUrl(candidate.data.image_url),
        notes: candidate.data.notes || undefined,
      });
    }
  }

  return validItems;
}
