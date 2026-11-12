import { supabase } from '../lib/supabase';
import type { Item, PackConfig, PackItem } from '../types';

const CACHE_PREFIX = 'peakpacker_cache_v1_';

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
    console.warn('Cache write failed', e);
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
    // ignore
  }
}

/**
 * Supprime proprement une image hébergée sur Supabase Storage si elle appartient au bucket `images`
 */
export async function removeStorageImageIfOwned(imageUrl?: string) {
  if (!imageUrl || !imageUrl.includes('/storage/v1/object/public/images/')) return;
  const matches = imageUrl.match(/public\/images\/(.+)$/);
  if (matches && matches[1]) {
    await supabase.storage.from('images').remove([matches[1]]).catch(console.warn);
  }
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
      .from('inventory')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw error;
    }

    const items = (data as Item[]) || [];
    setCachedData(`inventory_${userId}`, items);
    return items;
  },

  async save(userId: string, itemData: Partial<Item>): Promise<void> {
    const payload: Record<string, any> = {
      name: itemData.name,
      category: itemData.category,
      brand: itemData.brand,
      weight: itemData.weight,
      price: itemData.price || 0,
      currency: itemData.currency || localStorage.getItem('preferred_devise') || '€',
      url: itemData.url,
      image_url: itemData.image_url,
      quantity: itemData.quantity || 1,
      notes: itemData.notes
    };

    if (itemData.id) {
      const { error } = await supabase.from('inventory').update(payload).eq('id', itemData.id);
      if (error) {
        // Fallback si la colonne currency n'a pas encore été ajoutée par l'utilisateur dans Supabase
        if (error.message?.includes('currency')) {
          delete payload.currency;
          const retry = await supabase.from('inventory').update(payload).eq('id', itemData.id);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    } else {
      payload.user_id = userId;
      const { error } = await supabase.from('inventory').insert(payload);
      if (error) {
        if (error.message?.includes('currency')) {
          delete payload.currency;
          const retry = await supabase.from('inventory').insert(payload);
          if (retry.error) throw retry.error;
          return;
        }
        throw error;
      }
    }
  },

  async remove(id: string, imageUrl?: string): Promise<void> {
    const { error } = await supabase.from('inventory').delete().eq('id', id);
    if (error) throw error;
    await removeStorageImageIfOwned(imageUrl);
  }
};

// ==========================================
// 2. SACS / CONFIGURATIONS
// ==========================================
export const bagsService = {
  getCached(userId: string): { configs: PackConfig[]; inventory: Item[] } | null {
    return getCachedData<{ configs: PackConfig[]; inventory: Item[] }>(`bags_${userId}`);
  },

  async fetchAllWithInventory(userId: string): Promise<{ configs: PackConfig[]; inventory: Item[] }> {
    const [{ data: invData, error: invError }, { data: bagsData, error: bagsError }] = await Promise.all([
      supabase.from('inventory').select('*'),
      supabase
        .from('bags')
        .select('*, bag_items(*, item:inventory(*)), bag_collaborators(user_id, role, email)')
        .order('created_at', { ascending: false })
    ]);

    if (invError || bagsError) {
      const cached = this.getCached(userId);
      if (cached) return cached;
      throw invError || bagsError;
    }

    const inventory = (invData as Item[]) || [];
    const configs: PackConfig[] = (bagsData || []).map((b: any) => ({
      id: b.id,
      name: b.name,
      icon: b.icon,
      user_id: b.user_id,
      invite_token: b.invite_token,
      collaborators: b.bag_collaborators || [],
      items: (b.bag_items || []).map((bi: any) => ({
        id: bi.id,
        item: bi.item as Item,
        isConsumable: bi.is_consumable,
        isWorn: bi.is_worn,
        quantity: bi.quantity,
        assigned_to: bi.assigned_to
      }))
    }));

    const result = { configs, inventory };
    setCachedData(`bags_${userId}`, result);
    return result;
  },

  async duplicateBag(userId: string, userEmail: string, sourceBag: PackConfig): Promise<string> {
    const { data: newBag, error: bagError } = await supabase
      .from('bags')
      .insert({
        name: `${sourceBag.name} (Copie)`,
        icon: sourceBag.icon || 'Backpack',
        user_id: userId
      })
      .select()
      .single();

    if (bagError || !newBag) throw bagError || new Error('Impossible de dupliquer le sac');

    await supabase.from('bag_collaborators').insert({
      bag_id: newBag.id,
      user_id: userId,
      email: userEmail,
      role: 'owner'
    });

    if (sourceBag.items.length > 0) {
      const itemsPayload = sourceBag.items
        .filter((pi) => pi.item?.id)
        .map((pi: PackItem) => ({
          bag_id: newBag.id,
          inventory_id: pi.item.id,
          is_consumable: pi.isConsumable,
          is_worn: pi.isWorn,
          quantity: pi.quantity,
          assigned_to: userId
        }));

      if (itemsPayload.length > 0) {
        const { error: itemsError } = await supabase.from('bag_items').insert(itemsPayload);
        if (itemsError) throw itemsError;
      }
    }

    return newBag.id;
  }
};
