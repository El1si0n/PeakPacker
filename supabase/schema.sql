-- =============================================================================
-- PEAKPACKER — SCHÉMA SQL COMPLET & MIGRATIONS (Idempotent)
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
    weight NUMERIC NOT NULL DEFAULT 0,
    price NUMERIC DEFAULT 0,
    currency TEXT DEFAULT '€',
    url TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ajout de la colonne currency si la table existait déjà
ALTER TABLE public.inventory ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT '€';

-- 2. Table : CONFIGURATIONS DE SACS (bags)
CREATE TABLE IF NOT EXISTS public.bags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Nouvelle Expédition',
    icon TEXT DEFAULT 'Backpack',
    invite_token UUID DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ajout du token d'invitation sécurisé si la table existait déjà
ALTER TABLE public.bags ADD COLUMN IF NOT EXISTS invite_token UUID DEFAULT gen_random_uuid();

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
    quantity INTEGER NOT NULL DEFAULT 1,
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
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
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
    weight NUMERIC NOT NULL DEFAULT 0,
    price NUMERIC DEFAULT 0,
    currency TEXT DEFAULT '€',
    url TEXT,
    image_url TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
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
-- FONCTIONS RPC UTILES (Suppression de compte RGPD & Invitation par Token)
-- =============================================================================

-- Fonction RPC permettant à un utilisateur connecté de supprimer son propre compte
-- (et toutes ses données en cascade grâce à ON DELETE CASCADE)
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

    -- Supprime les fichiers images de l'utilisateur dans le bucket 'images' s'il y en a
    DELETE FROM storage.objects
    WHERE bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text;

    -- Supprime l'utilisateur dans auth.users (déclenche ON DELETE CASCADE sur toutes les tables)
    DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;

-- Fonction RPC pour rejoindre un sac via son invite_token ou son id
CREATE OR REPLACE FUNCTION public.join_bag_by_token(token_or_id UUID, user_email TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    target_bag_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Non authentifié';
    END IF;

    SELECT id INTO target_bag_id
    FROM public.bags
    WHERE invite_token = token_or_id OR id = token_or_id
    LIMIT 1;

    IF target_bag_id IS NULL THEN
        RAISE EXCEPTION 'Sac introuvable ou lien expiré';
    END IF;

    INSERT INTO public.bag_collaborators (bag_id, user_id, email, role)
    VALUES (target_bag_id, auth.uid(), user_email, 'member')
    ON CONFLICT (bag_id, user_id) DO NOTHING;

    RETURN target_bag_id;
END;
$$;
