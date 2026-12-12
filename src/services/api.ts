import { compressImageToWebP } from "../lib/imageCompression";
import { normalizeCategory } from "../lib/packMetrics";
import { supabase } from "../lib/supabase";
import type {
  BagCollaborator,
  BagSummaryForChecklist,
  BivouacLog,
  Item,
  ItemDraft,
  PackConfig,
  PackItem,
  SharedPackRecord,
  Task,
  TaskCategory,
  UserStats,
} from "../types";

const CACHE_PREFIX = "peakpacker_cache_v1_";

export function getCachedData<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setCachedData<T>(key: string, data: T): void {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch (e) {
    console.warn("Cache write failed", e);
  }
}

export function clearUserCache(): void {
  try {
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(CACHE_PREFIX)) {
        localStorage.removeItem(k);
      }
    });
  } catch {
    // ignore storage restriction errors
  }
}

// ==========================================
// 0. STORAGE (UPLOAD WEBP & CLEANUP)
// ==========================================
export async function removeStorageImageIfOwned(imageUrl?: string | null): Promise<void> {
  if (!imageUrl || !imageUrl.includes("/storage/v1/object/public/images/")) return;
  const matches = imageUrl.match(/public\/images\/(.+)$/);
  const objectPath = matches?.[1];
  if (objectPath) {
    await supabase.storage.from("images").remove([objectPath]).catch(console.warn);
  }
}

export const storageService = {
  async uploadWebPImage(userId: string, file: File): Promise<string> {
    if (file.size > 15 * 1024 * 1024) {
      throw new Error("L'image ne doit pas dépasser 15 Mo avant compression.");
    }
    const compressedBlob = await compressImageToWebP(file, 1280, 1280, 0.82);
    const randomId = crypto.randomUUID().slice(0, 12);
    const filePath = `${userId}/${randomId}_${Date.now()}.webp`;

    const { error: uploadError } = await supabase.storage
      .from("images")
      .upload(filePath, compressedBlob, {
        contentType: "image/webp",
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("images").getPublicUrl(filePath);
    return data.publicUrl;
  },

  removeIfOwned: removeStorageImageIfOwned,
};

function buildItemPayload(itemData: Partial<ItemDraft>, fallbackCurrency?: string): Record<string, unknown> {
  const preferred = fallbackCurrency || localStorage.getItem("preferred_devise") || "€";
  return {
    name: (itemData.name ?? "").trim(),
    category: normalizeCategory(itemData.category),
    brand: itemData.brand?.trim() || null,
    weight: Number.isFinite(itemData.weight) ? Math.max(0, itemData.weight ?? 0) : 0,
    price: Number.isFinite(itemData.price) ? Math.max(0, itemData.price ?? 0) : 0,
    currency: itemData.currency || preferred,
    url: itemData.url?.trim() || null,
    image_url: itemData.image_url?.trim() || null,
    quantity: Number.isFinite(itemData.quantity) ? Math.max(1, Math.round(itemData.quantity ?? 1)) : 1,
    notes: itemData.notes?.trim() || null,
  };
}

// ==========================================
// 1. INVENTAIRE
// ==========================================
export const inventoryService = {
  getCached(userId: string): Item[] | null {
    return getCachedData<Item[]>(`inventory_${userId}`);
  },

  async fetchAll(userId: string): Promise<Item[]> {
    const { data, error } = await supabase
      .from("inventory")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw error;
    }

    const items = ((data ?? []) as Item[]).map((item) => ({
      ...item,
      category: normalizeCategory(item.category),
    }));
    setCachedData(`inventory_${userId}`, items);
    return items;
  },

  async save(userId: string, itemData: Partial<ItemDraft>): Promise<void> {
    const payload = buildItemPayload(itemData);

    if (itemData.id) {
      const { error } = await supabase.from("inventory").update(payload).eq("id", itemData.id);
      if (error) {
        if (error.message?.includes("currency")) {
          delete payload.currency;
          const retry = await supabase.from("inventory").update(payload).eq("id", itemData.id);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    } else {
      const insertPayload: Record<string, unknown> = { ...payload, user_id: userId };
      const { error } = await supabase.from("inventory").insert(insertPayload);
      if (error) {
        if (error.message?.includes("currency")) {
          delete insertPayload.currency;
          const retry = await supabase.from("inventory").insert(insertPayload);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    }
  },

  async insertMany(userId: string, drafts: ReadonlyArray<ItemDraft>): Promise<void> {
    if (drafts.length === 0) return;
    const rows: Array<Record<string, unknown>> = drafts.map((d) => ({
      ...buildItemPayload(d),
      user_id: userId,
    }));
    const { error } = await supabase.from("inventory").insert(rows);
    if (error) {
      if (error.message?.includes("currency")) {
        const withoutCurrency = rows.map((row) => {
          const copy: Record<string, unknown> = { ...row };
          delete copy.currency;
          return copy;
        });
        const retry = await supabase.from("inventory").insert(withoutCurrency);
        if (retry.error) throw retry.error;
        return;
      }
      throw error;
    }
  },

  async remove(id: string, imageUrl?: string | null): Promise<void> {
    const { error } = await supabase.from("inventory").delete().eq("id", id);
    if (error) throw error;
    await removeStorageImageIfOwned(imageUrl);
  },
};

// ==========================================
// 2. SACS / CONFIGURATIONS
// ==========================================
interface RawBagItemRow {
  id: string;
  is_consumable: boolean;
  is_worn: boolean;
  quantity: number;
  assigned_to?: string | null;
  item: Item | null;
}

interface RawBagRow {
  id: string;
  name: string;
  icon?: string | null;
  user_id?: string;
  invite_token?: string | null;
  bag_collaborators?: BagCollaborator[] | null;
  bag_items?: RawBagItemRow[] | null;
}

export const bagsService = {
  getCached(userId: string): { configs: PackConfig[]; inventory: Item[] } | null {
    return getCachedData<{ configs: PackConfig[]; inventory: Item[] }>(`bags_${userId}`);
  },

  async fetchAllWithInventory(userId: string): Promise<{ configs: PackConfig[]; inventory: Item[] }> {
    const [{ data: invData, error: invError }, { data: bagsData, error: bagsError }] = await Promise.all([
      supabase.from("inventory").select("*").order("created_at", { ascending: false }),
      supabase
        .from("bags")
        .select("*, bag_items(*, item:inventory(*)), bag_collaborators(user_id, role, email)")
        .order("created_at", { ascending: false }),
    ]);

    if (invError || bagsError) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw invError || bagsError;
    }

    const inventory = ((invData ?? []) as Item[]).map((i) => ({
      ...i,
      category: normalizeCategory(i.category),
    }));

    const rawBags = (bagsData ?? []) as RawBagRow[];
    const configs: PackConfig[] = rawBags
      .filter((b) => {
        if (b.user_id === userId) return true;
        return (b.bag_collaborators ?? []).some((c) => c.user_id === userId);
      })
      .map((b) => ({
        id: b.id,
        name: b.name,
        icon: b.icon,
        user_id: b.user_id,
        invite_token: b.invite_token,
        collaborators: b.bag_collaborators ?? [],
        items: (b.bag_items ?? [])
          .filter((bi): bi is RawBagItemRow & { item: Item } => bi.item !== null && bi.item !== undefined)
          .map((bi) => ({
            id: bi.id,
            item: {
              ...bi.item,
              category: normalizeCategory(bi.item.category),
            },
            isConsumable: Boolean(bi.is_consumable),
            isWorn: Boolean(bi.is_worn),
            quantity: Math.max(1, bi.quantity || 1),
            assigned_to: bi.assigned_to,
          })),
      }));

    const result = { configs, inventory };
    setCachedData(`bags_${userId}`, result);
    return result;
  },

  async fetchChecklistSummaries(userId: string): Promise<BagSummaryForChecklist[]> {
    const { data, error } = await supabase
      .from("bags")
      .select("id, name, icon, user_id, bag_collaborators(user_id), bag_items(quantity, assigned_to, item:inventory(name))");

    if (error || !data) return [];

    const rows = data as unknown as Array<
      BagSummaryForChecklist & { bag_collaborators?: Array<{ user_id: string }> | null }
    >;

    return rows.filter(
      (b) => b.user_id === userId || (b.bag_collaborators ?? []).some((c) => c.user_id === userId)
    );
  },

  async createBag(userId: string, userEmail: string): Promise<string> {
    const { data, error } = await supabase
      .from("bags")
      .insert({ name: "Nouvelle Expédition", user_id: userId })
      .select()
      .single();

    if (error || !data) throw error ?? new Error("Impossible de créer le sac");
    const bagId = (data as { id: string }).id;

    await supabase.from("bag_collaborators").insert({
      bag_id: bagId,
      user_id: userId,
      email: userEmail,
      role: "owner",
    });

    return bagId;
  },

  async updateBag(bagId: string, updates: { name?: string; icon?: string }): Promise<void> {
    const { error } = await supabase.from("bags").update(updates).eq("id", bagId);
    if (error) throw error;
  },

  async deleteBag(bagId: string): Promise<void> {
    const { error } = await supabase.from("bags").delete().eq("id", bagId);
    if (error) throw error;
  },

  async leaveBag(bagId: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from("bag_collaborators")
      .delete()
      .eq("bag_id", bagId)
      .eq("user_id", userId);
    if (error) throw error;
  },

  async joinBagByToken(tokenOrId: string, userId: string, userEmail: string): Promise<string> {
    const { data: rpcBagId, error: rpcError } = await supabase.rpc("join_bag_by_token", {
      token_or_id: tokenOrId,
      user_email: userEmail || "Anonyme",
    });

    if (!rpcError && typeof rpcBagId === "string" && rpcBagId) {
      return rpcBagId;
    }

    // Fallback de compatibilité si la RPC n'est pas encore installée dans Supabase
    const { data: existing } = await supabase
      .from("bag_collaborators")
      .select("id")
      .eq("bag_id", tokenOrId)
      .eq("user_id", userId)
      .maybeSingle();

    if (!existing) {
      const { error } = await supabase.from("bag_collaborators").insert({
        bag_id: tokenOrId,
        user_id: userId,
        email: userEmail || "Anonyme",
        role: "member",
      });
      if (error) throw error;
    }
    return tokenOrId;
  },

  async duplicateBag(userId: string, userEmail: string, sourceBag: PackConfig): Promise<string> {
    const { data: newBag, error: bagError } = await supabase
      .from("bags")
      .insert({
        name: `${sourceBag.name} (Copie)`,
        icon: sourceBag.icon || "Backpack",
        user_id: userId,
      })
      .select()
      .single();

    if (bagError || !newBag) throw bagError ?? new Error("Impossible de dupliquer le sac");
    const newBagId = (newBag as { id: string }).id;

    await supabase.from("bag_collaborators").insert({
      bag_id: newBagId,
      user_id: userId,
      email: userEmail,
      role: "owner",
    });

    if (sourceBag.items.length > 0) {
      const itemsPayload = sourceBag.items
        .filter((pi) => Boolean(pi.item?.id))
        .map((pi: PackItem) => ({
          bag_id: newBagId,
          inventory_id: pi.item.id,
          is_consumable: pi.isConsumable,
          is_worn: pi.isWorn,
          quantity: pi.quantity,
          assigned_to: userId,
        }));

      if (itemsPayload.length > 0) {
        const { error: itemsError } = await supabase.from("bag_items").insert(itemsPayload);
        if (itemsError) throw itemsError;
      }
    }

    return newBagId;
  },

  async addItemToBag(bagId: string, inventoryId: string, assignedTo: string): Promise<PackItem> {
    const { data, error } = await supabase
      .from("bag_items")
      .insert({
        bag_id: bagId,
        inventory_id: inventoryId,
        is_consumable: false,
        is_worn: false,
        quantity: 1,
        assigned_to: assignedTo,
      })
      .select("*, item:inventory(*)")
      .single();

    if (error || !data) throw error ?? new Error("Impossible d'ajouter l'équipement au sac");
    const row = data as unknown as RawBagItemRow;
    if (!row.item) throw new Error("Équipement introuvable");

    return {
      id: row.id,
      item: {
        ...row.item,
        category: normalizeCategory(row.item.category),
      },
      isConsumable: row.is_consumable,
      isWorn: row.is_worn,
      quantity: row.quantity,
      assigned_to: row.assigned_to,
    };
  },

  async updateBagItem(
    bagItemId: string,
    updates: { is_consumable?: boolean; is_worn?: boolean; quantity?: number; assigned_to?: string }
  ): Promise<void> {
    const { error } = await supabase.from("bag_items").update(updates).eq("id", bagItemId);
    if (error) throw error;
  },

  async removeBagItem(bagItemId: string): Promise<void> {
    const { error } = await supabase.from("bag_items").delete().eq("id", bagItemId);
    if (error) throw error;
  },
};

// ==========================================
// 3. CHECK-LIST / TÂCHES
// ==========================================
export const tasksService = {
  getCached(userId: string): Task[] | null {
    return getCachedData<Task[]>(`tasks_${userId}`);
  },

  setCached(userId: string, tasks: Task[]): void {
    setCachedData(`tasks_${userId}`, tasks);
  },

  async fetchAll(userId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("order_index", { ascending: true });

    if (error) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw error;
    }

    const tasks = (data ?? []) as Task[];
    this.setCached(userId, tasks);
    return tasks;
  },

  async create(userId: string, category: TaskCategory, orderIndex: number, text = ""): Promise<Task> {
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: userId,
        text,
        category,
        completed: false,
        order_index: orderIndex,
      })
      .select()
      .single();

    if (error || !data) throw error ?? new Error("Impossible d'ajouter la tâche");
    return data as Task;
  },

  async update(taskId: string, updates: Partial<Pick<Task, "text" | "completed" | "order_index">>): Promise<void> {
    const { error } = await supabase.from("tasks").update(updates).eq("id", taskId);
    if (error) throw error;
  },

  async upsertOrder(userId: string, tasks: ReadonlyArray<Task>): Promise<void> {
    if (tasks.length === 0) return;
    const payload = tasks.map((t) => ({
      id: t.id,
      user_id: userId,
      text: t.text,
      category: t.category,
      completed: t.completed,
      order_index: t.order_index,
    }));
    const { error } = await supabase.from("tasks").upsert(payload, { onConflict: "id" });
    if (error) throw error;
  },

  async replaceEquipmentTasks(
    userId: string,
    existingIdsToDelete: ReadonlyArray<string>,
    itemNames: ReadonlyArray<string>
  ): Promise<Task[]> {
    if (existingIdsToDelete.length > 0) {
      const { error: delError } = await supabase.from("tasks").delete().in("id", [...existingIdsToDelete]);
      if (delError) throw delError;
    }

    if (itemNames.length === 0) return [];

    const payload = itemNames.map((name, index) => ({
      user_id: userId,
      text: name,
      category: "Équipement" as TaskCategory,
      completed: false,
      order_index: index,
    }));

    const { data, error } = await supabase.from("tasks").insert(payload).select();
    if (error) throw error;
    return (data ?? []) as Task[];
  },

  async remove(taskId: string): Promise<void> {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (error) throw error;
  },

  async clearAll(userId: string): Promise<void> {
    const { error } = await supabase.from("tasks").delete().eq("user_id", userId);
    if (error) throw error;
  },
};

// ==========================================
// 4. BIVOUAC SPOTS
// ==========================================
export const bivouacService = {
  getCached(userId: string): BivouacLog[] | null {
    return getCachedData<BivouacLog[]>(`bivouacs_${userId}`);
  },

  setCached(userId: string, logs: BivouacLog[]): void {
    setCachedData(`bivouacs_${userId}`, logs);
  },

  async fetchAll(userId: string): Promise<BivouacLog[]> {
    const { data, error } = await supabase
      .from("bivouac_spots")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (error) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw error;
    }

    const logs = (data ?? []) as BivouacLog[];
    this.setCached(userId, logs);
    return logs;
  },

  async save(
    userId: string,
    spot: Omit<BivouacLog, "id" | "user_id">,
    editingId?: string | null,
    previousImageUrl?: string | null
  ): Promise<BivouacLog> {
    const payload = {
      user_id: userId,
      lat: spot.lat,
      lng: spot.lng,
      title: spot.title.trim(),
      description: spot.description.trim(),
      rating: Math.min(5, Math.max(1, Math.round(spot.rating))),
      date: spot.date,
      companions: spot.companions?.trim() || null,
      image_url: spot.image_url?.trim() || null,
      weather: spot.weather || "Sun",
    };

    if (editingId) {
      if (previousImageUrl && previousImageUrl !== payload.image_url) {
        await removeStorageImageIfOwned(previousImageUrl);
      }
      const { data, error } = await supabase
        .from("bivouac_spots")
        .update(payload)
        .eq("id", editingId)
        .select()
        .single();
      if (error || !data) throw error ?? new Error("Impossible de mettre à jour le spot");
      return data as BivouacLog;
    }

    const { data, error } = await supabase.from("bivouac_spots").insert(payload).select().single();
    if (error || !data) throw error ?? new Error("Impossible d'enregistrer le spot");
    return data as BivouacLog;
  },

  async remove(spotId: string, imageUrl?: string | null): Promise<void> {
    const { error } = await supabase.from("bivouac_spots").delete().eq("id", spotId);
    if (error) throw error;
    await removeStorageImageIfOwned(imageUrl);
  },
};

// ==========================================
// 5. RADAR / WISHLIST
// ==========================================
export const radarService = {
  getCached(userId: string): Item[] | null {
    return getCachedData<Item[]>(`radar_${userId}`);
  },

  async fetchAll(userId: string): Promise<Item[]> {
    const { data, error } = await supabase
      .from("radar_items")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw error;
    }

    const items = ((data ?? []) as Item[]).map((i) => ({
      ...i,
      category: normalizeCategory(i.category),
    }));
    setCachedData(`radar_${userId}`, items);
    return items;
  },

  async save(userId: string, itemData: Partial<ItemDraft>, fallbackCurrency?: string): Promise<void> {
    const payload = buildItemPayload(itemData, fallbackCurrency);

    if (itemData.id) {
      const { error } = await supabase.from("radar_items").update(payload).eq("id", itemData.id);
      if (error) {
        if (error.message?.includes("currency")) {
          delete payload.currency;
          const retry = await supabase.from("radar_items").update(payload).eq("id", itemData.id);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    } else {
      const insertPayload: Record<string, unknown> = { ...payload, user_id: userId };
      const { error } = await supabase.from("radar_items").insert(insertPayload);
      if (error) {
        if (error.message?.includes("currency")) {
          delete insertPayload.currency;
          const retry = await supabase.from("radar_items").insert(insertPayload);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    }
  },

  async remove(id: string, imageUrl?: string | null): Promise<void> {
    const { error } = await supabase.from("radar_items").delete().eq("id", id);
    if (error) throw error;
    await removeStorageImageIfOwned(imageUrl);
  },

  async transferToInventory(userId: string, item: Item): Promise<void> {
    await inventoryService.save(userId, {
      name: item.name,
      category: item.category,
      brand: item.brand ?? undefined,
      weight: item.weight,
      price: item.price ?? 0,
      currency: item.currency ?? undefined,
      url: item.url ?? undefined,
      image_url: item.image_url ?? undefined,
      quantity: item.quantity || 1,
      notes: item.notes ? `Acheté depuis Achats. ${item.notes}` : "Acheté depuis Achats.",
    });

    const { error } = await supabase.from("radar_items").delete().eq("id", item.id);
    if (error) throw error;
  },
};

// ==========================================
// 6. PARTAGE PUBLIC EN LECTURE SEULE
// ==========================================
export const shareService = {
  async publishPack(userId: string, name: string, items: ReadonlyArray<PackItem>): Promise<string> {
    const shareId = crypto.randomUUID();
    const { error } = await supabase.from("public_shared_packs").insert({
      id: shareId,
      name,
      user_id: userId,
      data: items,
    });
    if (error) throw error;
    return shareId;
  },

  async fetchSharedPack(id: string): Promise<SharedPackRecord | null> {
    const { data, error } = await supabase
      .from("public_shared_packs")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    const record = data as {
      id: string;
      user_id?: string | null;
      name: string;
      data?: unknown;
      created_at?: string;
    };

    const safeItems = Array.isArray(record.data) ? (record.data as PackItem[]) : [];
    return {
      id: record.id,
      user_id: record.user_id,
      name: record.name,
      data: safeItems,
      created_at: record.created_at,
    };
  },
};

// ==========================================
// 7. COMPTE & STATISTIQUES UTILISATEUR
// ==========================================
export const accountService = {
  async fetchStats(userId: string): Promise<UserStats> {
    const [{ count: iCount }, { count: bCount }, { count: mCount }] = await Promise.all([
      supabase.from("inventory").select("*", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("bags").select("*", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("bivouac_spots").select("*", { count: "exact", head: true }).eq("user_id", userId),
    ]);

    return {
      items: iCount ?? 0,
      bags: bCount ?? 0,
      bivouacs: mCount ?? 0,
    };
  },

  async deleteOwnAccount(userId: string): Promise<{ fullAccountDeleted: boolean }> {
    const { error } = await supabase.rpc("delete_user");
    if (!error) {
      clearUserCache();
      return { fullAccountDeleted: true };
    }

    // Si la RPC delete_user n'a pas encore été installée dans Supabase, on nettoie les tables applicatives
    // et on informe honnêtement l'utilisateur que l'identifiant Auth nécessite la RPC SQL.
    await Promise.all([
      supabase.from("bag_items").delete().eq("assigned_to", userId),
      supabase.from("bag_collaborators").delete().eq("user_id", userId),
      supabase.from("bags").delete().eq("user_id", userId),
      supabase.from("inventory").delete().eq("user_id", userId),
      supabase.from("bivouac_spots").delete().eq("user_id", userId),
      supabase.from("radar_items").delete().eq("user_id", userId),
      supabase.from("tasks").delete().eq("user_id", userId),
      supabase.from("public_shared_packs").delete().eq("user_id", userId),
    ]);
    clearUserCache();
    return { fullAccountDeleted: false };
  },
};
