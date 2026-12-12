# PeakPacker — Règles Projet pour l'Agent IA

Application PWA **React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Supabase** de gestion d'inventaire randonnée, conception de sacs ultra-légers, check-lists et carnet de bivouac.

## Commandes de vérification obligatoires
Avant de terminer toute modification de code, exécuter et faire passer à 100 % :
- `npm run check` (`tsc -b` + `eslint . --max-warnings 0` + `vitest run`)
- `npm run build` (`tsc -b && vite build` sans erreur)

## Architecture & Conventions strictes
1. **Modularité** : Garder chaque composant ou page concis et lisible (viser `< 300` lignes ; découper les sous-composants métier dans `src/components/` et la logique pure dans `src/lib/`).
2. **Accès Supabase centralisé** : Ne pas disperser d'appels `supabase.from(...)` ou `supabase.storage` directement dans `src/pages/`. Toute lecture/écriture passe par `src/services/api.ts`.
3. **Sécurité Base de Données** : Toute évolution de table/colonne doit être répercutée de façon idempotente dans `supabase/schema.sql` avec `ENABLE ROW LEVEL SECURITY`, ses politiques `CREATE POLICY` et ses index sur clés étrangères. Ne jamais commiter `.env` ni `dev-dist/`.
4. **Typage strict** : `strict` et `noUncheckedIndexedAccess` sont actifs. Interdiction d'utiliser `any` ou `@ts-ignore`. Valider les entrées externes (import CSV, données JSONB partagées) avec `zod`.

## Standards UI/UX & Web Moderne (Tailwind CSS v4)
- **Langue** : Interface 100 % en français (`<html lang="fr">`, messages d'erreur Auth/API traduits en français).
- **Tailwind CSS v4** : Tokens dans `@theme` de `src/index.css`. **Attention** : `tailwindcss-animate` n'est PAS installé — ne jamais utiliser `animate-in`, `fade-in` ou `zoom-in-95` ; utiliser les animations CSS de `src/index.css`, `@starting-style` ou Framer Motion en respectant `prefers-reduced-motion`.
- **Modales & Dialogues** : Utiliser systématiquement le composant `<Modal>` (`src/components/Modal.tsx`) basé sur l'élément HTML natif `<dialog>` (`showModal()`, fermeture native `Échap`, `::backdrop`, zéro guerre de `z-index`).
- **Typographie & Métriques** : Police auto-hébergée `@fontsource-variable/inter`. Toujours appliquer `tabular-nums` sur les poids (`g` / `kg`), prix, compteurs et coordonnées GPS.
- **Accessibilité & Mobile** : Associer chaque `<label htmlFor>` à l'`id` de son champ (ou fournir un `aria-label` explicite sur les boutons icône), renseigner `autocomplete` sur les formulaires Auth/Compte, respecter des cibles tactiles confortables et `env(safe-area-inset-bottom)` sur la barre de navigation mobile.
