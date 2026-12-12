import { CATEGORIES, type Category, type CategoryWeightSlice, type Item, type PackItem, type PackMetrics } from "../types";

const CATEGORY_ALIASES: Record<string, Category> = {
  pack: "Sac",
  backpack: "Sac",
  shelter: "Abri",
  tent: "Abri",
  sleep: "Couchage",
  "sleeping system": "Couchage",
  clothing: "Vêtements",
  clothes: "Vêtements",
  vetements: "Vêtements",
  cooking: "Cuisine",
  kitchen: "Cuisine",
  food: "Nourriture",
  water: "Hydratation",
  hydration: "Hydratation",
  hygiene: "Hygiène",
  "first aid": "Secours",
  medical: "Secours",
  electronics: "Électronique",
  electronique: "Électronique",
  accessories: "Accessoires",
};

export function normalizeCategory(raw?: string | null): Category {
  if (!raw) return "Autre";
  const lower = raw.trim().toLowerCase();
  const exact = CATEGORIES.find((c) => c.toLowerCase() === lower);
  if (exact) return exact;
  return CATEGORY_ALIASES[lower] ?? "Autre";
}

export function sanitizeExternalUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function formatWeight(grams: number): string {
  const safeGrams = Number.isFinite(grams) ? Math.max(0, grams) : 0;
  if (safeGrams >= 1000) {
    return `${(safeGrams / 1000).toFixed(2)} kg`;
  }
  return `${Math.round(safeGrams)} g`;
}

export function calculatePackMetrics(packItems: ReadonlyArray<Partial<PackItem>>): PackMetrics {
  let base = 0;
  let consumable = 0;
  let worn = 0;

  for (const pi of packItems) {
    const unitWeight = Number.isFinite(pi.item?.weight) ? Math.max(0, pi.item?.weight ?? 0) : 0;
    const qty = Number.isFinite(pi.quantity) ? Math.max(0, pi.quantity ?? 1) : 1;
    const totalWeight = unitWeight * qty;

    if (pi.isWorn) {
      worn += totalWeight;
    } else if (pi.isConsumable) {
      consumable += totalWeight;
    } else {
      base += totalWeight;
    }
  }

  const totalOnBack = base + consumable;
  return {
    base,
    consumable,
    worn,
    totalOnBack,
    skinOutTotal: totalOnBack + worn,
  };
}

export function calculateCategoryBreakdown(
  packItems: ReadonlyArray<Partial<PackItem>>,
  includeWorn = false
): CategoryWeightSlice[] {
  const categoriesMap = new Map<Category, number>();

  for (const pi of packItems) {
    if (!includeWorn && pi.isWorn) continue;
    const category = normalizeCategory(pi.item?.category);
    const unitWeight = Number.isFinite(pi.item?.weight) ? Math.max(0, pi.item?.weight ?? 0) : 0;
    const qty = Number.isFinite(pi.quantity) ? Math.max(0, pi.quantity ?? 1) : 1;
    const weight = unitWeight * qty;
    if (weight > 0) {
      categoriesMap.set(category, (categoriesMap.get(category) ?? 0) + weight);
    }
  }

  return Array.from(categoriesMap.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function matchesItemSearch(item: Pick<Item, "name" | "brand" | "notes" | "category">, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.name.toLowerCase().includes(q) ||
    (item.brand?.toLowerCase().includes(q) ?? false) ||
    (item.notes?.toLowerCase().includes(q) ?? false) ||
    item.category.toLowerCase().includes(q)
  );
}

export function formatSpotDate(rawDate?: string): string {
  if (!rawDate) return "Date non renseignée";
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
