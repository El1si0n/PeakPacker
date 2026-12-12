-- =============================================================================
-- PEAKPACKER — SCHÉMA SQL COMPLET, RLS, STORAGE & INDEX (100% Idempotent)
-- Exécuter ce script dans le SQL Editor de Supabase (https://supabase.com/dashboard)
-- Il peut être exécuté sur une base existante (sans perte de données) ou neuve.
-- =============================================================================

-- 1. Table : INVENTAIRE (inventory)
CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Autre',
    brand TEXT,
    weight NUMERIC NOT NULL DEFAULT 0 CHECK (weight >= 0),
    price NUMERIC DEFAULT 0 CHECK (price >= 0),
    currency TEXT DEFAULT '€',
    url TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT '€';

-- 2. Table : CONFIGURATIONS DE SACS (bags)
CREATE TABLE IF NOT EXISTS public.bags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Nouvelle Expédition',
    icon TEXT DEFAULT 'Backpack',
    invite_token UUID NOT NULL DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bags ADD COLUMN IF NOT EXISTS invite_token UUID DEFAULT gen_random_uuid();
UPDATE public.bags SET invite_token = gen_random_uuid() WHERE invite_token IS NULL;

-- 3. Table : COLLABORATEURS DE SAC (bag_collaborators)
CREATE TABLE IF NOT EXISTS public.bag_collaborators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bag_id UUID NOT NULL REFERENCES public.bags(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    role TEXT NOT NULL DEFAULT 'member',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (bag_id, user_id)
);

-- 4. Table : ÉLÉMENTS DANS UN SAC (bag_items)
CREATE TABLE IF NOT EXISTS public.bag_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bag_id UUID NOT NULL REFERENCES public.bags(id) ON DELETE CASCADE,
    inventory_id UUID NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
    is_consumable BOOLEAN NOT NULL DEFAULT false,
    is_worn BOOLEAN NOT NULL DEFAULT false,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Table : CHECK-LIST / TÂCHES (tasks)
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    text TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Général',
    completed BOOLEAN NOT NULL DEFAULT false,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Table : SPOTS DE BIVOUAC (bivouac_spots)
CREATE TABLE IF NOT EXISTS public.bivouac_spots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    lat DOUBLE PRECISION NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng DOUBLE PRECISION NOT NULL CHECK (lng BETWEEN -180 AND 180),
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
    description TEXT,
    image_url TEXT,
    companions TEXT,
    weather TEXT DEFAULT 'Sun',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bivouac_spots ADD COLUMN IF NOT EXISTS weather TEXT DEFAULT 'Sun';

-- 7. Table : RADAR / WISHLIST (radar_items)
CREATE TABLE IF NOT EXISTS public.radar_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Autre',
    brand TEXT,
    weight NUMERIC NOT NULL DEFAULT 0 CHECK (weight >= 0),
    price NUMERIC DEFAULT 0 CHECK (price >= 0),
    currency TEXT DEFAULT '€',
    url TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.radar_items ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT '€';

-- 8. Table : SACS PARTAGÉS EN LECTURE SEULE (public_shared_packs)
CREATE TABLE IF NOT EXISTS public.public_shared_packs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    data JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- INDEX SUR CLÉS ÉTRANGÈRES (Performance PostgreSQL & RLS)
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_inventory_user_id ON public.inventory(user_id);
CREATE INDEX IF NOT EXISTS idx_bags_user_id ON public.bags(user_id);
CREATE INDEX IF NOT EXISTS idx_bags_invite_token ON public.bags(invite_token);
CREATE INDEX IF NOT EXISTS idx_bag_collaborators_bag_id ON public.bag_collaborators(bag_id);
CREATE INDEX IF NOT EXISTS idx_bag_collaborators_user_id ON public.bag_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_bag_items_bag_id ON public.bag_items(bag_id);
CREATE INDEX IF NOT EXISTS idx_bag_items_inventory_id ON public.bag_items(inventory_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user_order ON public.tasks(user_id, order_index);
CREATE INDEX IF NOT EXISTS idx_bivouac_spots_user_id ON public.bivouac_spots(user_id);
CREATE INDEX IF NOT EXISTS idx_radar_items_user_id ON public.radar_items(user_id);
CREATE INDEX IF NOT EXISTS idx_public_shared_packs_user_id ON public.public_shared_packs(user_id);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) SUR TOUTES LES TABLES
-- =============================================================================
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bag_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bag_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bivouac_spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_shared_packs ENABLE ROW LEVEL SECURITY;

-- Helper : vérifie si l'utilisateur courant est propriétaire ou collaborateur d'un sac
CREATE OR REPLACE FUNCTION public.can_access_bag(target_bag_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bags b
    WHERE b.id = target_bag_id AND b.user_id = (SELECT auth.uid())
  ) OR EXISTS (
    SELECT 1 FROM public.bag_collaborators bc
    WHERE bc.bag_id = target_bag_id AND bc.user_id = (SELECT auth.uid())
  );
$$;

-- INVENTAIRE : CRUD propriétaire + lecture par les coéquipiers d'un sac partagé
DROP POLICY IF EXISTS "inventory_select" ON public.inventory;
CREATE POLICY "inventory_select" ON public.inventory FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.bag_items bi
      WHERE bi.inventory_id = inventory.id AND public.can_access_bag(bi.bag_id)
    )
  );

DROP POLICY IF EXISTS "inventory_insert" ON public.inventory;
CREATE POLICY "inventory_insert" ON public.inventory FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "inventory_update" ON public.inventory;
CREATE POLICY "inventory_update" ON public.inventory FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "inventory_delete" ON public.inventory;
CREATE POLICY "inventory_delete" ON public.inventory FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- BAGS
DROP POLICY IF EXISTS "bags_select" ON public.bags;
CREATE POLICY "bags_select" ON public.bags FOR SELECT TO authenticated
  USING (public.can_access_bag(id));

DROP POLICY IF EXISTS "bags_insert" ON public.bags;
CREATE POLICY "bags_insert" ON public.bags FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "bags_update" ON public.bags;
CREATE POLICY "bags_update" ON public.bags FOR UPDATE TO authenticated
  USING (public.can_access_bag(id));

DROP POLICY IF EXISTS "bags_delete" ON public.bags;
CREATE POLICY "bags_delete" ON public.bags FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- BAG_COLLABORATORS
DROP POLICY IF EXISTS "collab_select" ON public.bag_collaborators;
CREATE POLICY "collab_select" ON public.bag_collaborators FOR SELECT TO authenticated
  USING (public.can_access_bag(bag_id));

DROP POLICY IF EXISTS "collab_insert_owner" ON public.bag_collaborators;
CREATE POLICY "collab_insert_owner" ON public.bag_collaborators FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.bags b WHERE b.id = bag_id AND b.user_id = (SELECT auth.uid()))
  );

DROP POLICY IF EXISTS "collab_delete" ON public.bag_collaborators;
CREATE POLICY "collab_delete" ON public.bag_collaborators FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.bags b WHERE b.id = bag_id AND b.user_id = (SELECT auth.uid()))
  );

-- BAG_ITEMS
DROP POLICY IF EXISTS "bag_items_all" ON public.bag_items;
CREATE POLICY "bag_items_all" ON public.bag_items FOR ALL TO authenticated
  USING (public.can_access_bag(bag_id)) WITH CHECK (public.can_access_bag(bag_id));

-- TABLES PRIVÉES (tasks, bivouac_spots, radar_items)
DROP POLICY IF EXISTS "tasks_owner_all" ON public.tasks;
CREATE POLICY "tasks_owner_all" ON public.tasks FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "bivouac_owner_all" ON public.bivouac_spots;
CREATE POLICY "bivouac_owner_all" ON public.bivouac_spots FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "radar_owner_all" ON public.radar_items;
CREATE POLICY "radar_owner_all" ON public.radar_items FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

-- PUBLIC_SHARED_PACKS (Lecture publique anon + authenticated, écriture/suppression propriétaire)
DROP POLICY IF EXISTS "shared_packs_public_read" ON public.public_shared_packs;
CREATE POLICY "shared_packs_public_read" ON public.public_shared_packs FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "shared_packs_owner_insert" ON public.public_shared_packs;
CREATE POLICY "shared_packs_owner_insert" ON public.public_shared_packs FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "shared_packs_owner_delete" ON public.public_shared_packs;
CREATE POLICY "shared_packs_owner_delete" ON public.public_shared_packs FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- =============================================================================
-- BUCKET STORAGE 'images' & POLITIQUES D'ISOLATION PAR DOSSIER UTILISATEUR
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('images', 'images', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE
SET file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "images_public_read" ON storage.objects;
CREATE POLICY "images_public_read" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'images');

DROP POLICY IF EXISTS "images_owner_insert" ON storage.objects;
CREATE POLICY "images_owner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "images_owner_update" ON storage.objects;
CREATE POLICY "images_owner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "images_owner_delete" ON storage.objects;
CREATE POLICY "images_owner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- =============================================================================
-- FONCTIONS RPC DURCIES (Suppression de compte RGPD & Invitation par Token)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.delete_user()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Non authentifié';
    END IF;

    DELETE FROM storage.objects
    WHERE bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text;

    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

CREATE OR REPLACE FUNCTION public.join_bag_by_token(token_or_id UUID, user_email TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    target_bag_id UUID;
    verified_email TEXT;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Non authentifié';
    END IF;

    SELECT email INTO verified_email FROM auth.users WHERE id = auth.uid();

    SELECT id INTO target_bag_id
    FROM public.bags
    WHERE invite_token = token_or_id
    LIMIT 1;

    IF target_bag_id IS NULL THEN
        RAISE EXCEPTION 'Sac introuvable ou lien expiré';
    END IF;

    INSERT INTO public.bag_collaborators (bag_id, user_id, email, role)
    VALUES (target_bag_id, auth.uid(), COALESCE(verified_email, user_email, 'Anonyme'), 'member')
    ON CONFLICT (bag_id, user_id) DO NOTHING;

    RETURN target_bag_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_user() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.join_bag_by_token(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_bag_by_token(UUID, TEXT) TO authenticated;
