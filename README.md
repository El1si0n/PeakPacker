# PeakPacker

Application web progressive (**PWA**) dédiée aux randonneurs et adeptes du trek ultra-léger pour organiser leur matériel, concevoir leurs configurations de sac à plusieurs, préparer leur check-list de départ et cartographier leurs bivouacs.

## Fonctionnalités principales

- **Inventaire** : Base de données personnelle d'équipements (poids au gramme près, prix, devise, marque, notes, photo compressée en WebP ou URL, catalogue de matériel pré-rempli, import/export CSV).
- **Configurations de Sac (`/sac` & `/sac/:id`)** : Calcul en temps réel du *Poids de base*, des *Consommables*, du *Porté sur soi* et du *Total sur le dos*, répartition graphique par catégorie, collaboration temps réel multi-équipiers et publication en lecture seule (`/share/:id`).
- **Check-list (`/checkpoint`)** : Liste de préparation par catégories réordonnable par glisser-déposer, import automatique depuis un sac et impression PDF de terrain.
- **Carnet de Bivouac (`/bivouac`)** : Carte interactive (Voyager, Topo, Satellite, Dark) et liste des spots avec géolocalisation GPS, météo, note et photos compressées.
- **Achats / Radar (`/radar`)** : Suivi des futurs achats, calcul du budget cible et transfert en un clic vers l'inventaire.

## Stack technique

- **Frontend** : React 19, TypeScript 6 (`strict` + `noUncheckedIndexedAccess`), Vite 8, Tailwind CSS v4, React Router 7, Recharts 3, React-Leaflet 5, `@dnd-kit`, `vite-plugin-pwa`.
- **Backend** : Supabase (PostgreSQL avec Row-Level Security, Auth, Realtime, Storage WebP).
- **Qualité & Garde-fous IA** : ESLint 9 (`--max-warnings 0`), Vitest, Zod, `AGENTS.md`, `.agents/hooks.json`, GitHub Actions CI, Docker multi-stage + Nginx (Coolify).

## Démarrage rapide en local

1. Installer les dépendances :
   ```bash
   npm install
   ```
2. Configurer les variables d'environnement :
   ```bash
   cp .env.example .env
   # Renseigner VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY
   ```
3. Initialiser ou mettre à jour la base Supabase :
   Exécuter le script idempotent [`supabase/schema.sql`](./supabase/schema.sql) dans le *SQL Editor* du dashboard Supabase.
4. Lancer le serveur de développement :
   ```bash
   npm run dev
   ```

## Vérification qualité

```bash
npm run check   # Typecheck (tsc -b) + ESLint (0 warning) + Tests unitaires (Vitest)
npm run build   # Build de production PWA dans dist/
```
