import { z } from "zod";
import type { PackItem } from "../types";
import { normalizeCategory } from "./packMetrics";

const SharedItemInnerSchema = z.object({
  id: z.string().min(1).catch("item"),
  user_id: z.string().optional(),
  name: z.string().trim().min(1),
  category: z.string().optional(),
  brand: z.string().nullable().optional(),
  weight: z.number().finite().min(0).catch(0),
  price: z.number().finite().min(0).nullable().optional().catch(0),
  currency: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  quantity: z.number().int().min(1).optional().catch(1),
  notes: z.string().nullable().optional(),
});

const SharedPackItemSchema = z.object({
  id: z.string().min(1).catch(() => crypto.randomUUID()),
  item: SharedItemInnerSchema,
  isConsumable: z.boolean().catch(false),
  isWorn: z.boolean().catch(false),
  quantity: z.number().int().min(1).catch(1),
  assigned_to: z.string().nullable().optional(),
});

/**
 * Valide et normalise le tableau JSONB `public_shared_packs.data` avec Zod.
 * Les entrées malformées sont ignorées sans faire planter la page publique.
 */
export function parseSharedPackItems(raw: unknown): PackItem[] {
  if (!Array.isArray(raw)) return [];

  const validItems: PackItem[] = [];
  for (const entry of raw) {
    const parsed = SharedPackItemSchema.safeParse(entry);
    if (parsed.success) {
      validItems.push({
        id: parsed.data.id,
        item: {
          ...parsed.data.item,
          category: normalizeCategory(parsed.data.item.category),
          weight: parsed.data.item.weight,
          quantity: parsed.data.item.quantity ?? 1,
        },
        isConsumable: parsed.data.isConsumable,
        isWorn: parsed.data.isWorn,
        quantity: parsed.data.quantity,
        assigned_to: parsed.data.assigned_to ?? null,
      });
    }
  }
  return validItems;
}
