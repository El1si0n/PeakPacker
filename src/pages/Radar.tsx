import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Compass, Loader2, Plus, Radar as RadarIcon, Search, X } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { ItemCard } from "../components/ItemCard";
import { ItemModal } from "../components/ItemModal";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { BRANDS_DIRECTORY } from "../lib/brands";
import { formatWeight, matchesItemSearch } from "../lib/packMetrics";
import { radarService } from "../services/api";
import type { Item, ItemDraft } from "../types";

function BrandCard({ brand }: { brand: (typeof BRANDS_DIRECTORY)[number] }) {
  const [error, setError] = useState(false);
  return (
    <a
      href={brand.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col items-center justify-center gap-2 p-3 bg-[var(--surface-color)] border border-[var(--border-color)] rounded-2xl hover:border-[var(--color-primary)]/50 hover:shadow-sm transition-all min-w-[92px] flex-shrink-0"
    >
      <div className="w-11 h-11 flex-shrink-0 rounded-xl overflow-hidden flex items-center justify-center bg-white shadow-sm border border-[var(--border-color)] group-hover:scale-105 transition-transform duration-300">
        {!error ? (
          <img
            src={`https://www.google.com/s2/favicons?domain=${brand.domain}&sz=64`}
            alt={brand.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setError(true)}
            className="w-full h-full object-contain p-2"
          />
        ) : (
          <span className="text-[10px] font-bold text-gray-500">
            {brand.name.substring(0, 2).toUpperCase()}
          </span>
        )}
      </div>
      <span className="font-semibold text-[10px] text-center text-[var(--text-color)] truncate w-full group-hover:text-[var(--color-primary)] transition-colors uppercase tracking-wider">
        {brand.name}
      </span>
    </a>
  );
}

export default function Radar() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showBrands, setShowBrands] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [preferredCurrency, setPreferredCurrency] = useState(
    () => localStorage.getItem("preferred_devise") || "€"
  );

  useEffect(() => {
    const onCurrencyUpdate = () =>
      setPreferredCurrency(localStorage.getItem("preferred_devise") || "€");
    window.addEventListener("currency_updated", onCurrencyUpdate);
    return () => window.removeEventListener("currency_updated", onCurrencyUpdate);
  }, []);

  const loadRadarItems = useCallback(async (userId: string) => {
    const cached = radarService.getCached(userId);
    if (cached) {
      setItems(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const fresh = await radarService.fetchAll(userId);
      setItems(fresh);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void loadRadarItems(user.id);
    }
  }, [user?.id, loadRadarItems]);

  const handleSave = async (itemData: ItemDraft) => {
    if (!user) return;
    await radarService.save(user.id, itemData, preferredCurrency);
    await loadRadarItems(user.id);
  };

  const handleDelete = (id: string) => {
    const target = items.find((i) => i.id === id);
    confirm({
      title: "Retirer de la liste d'achats ?",
      message: "Êtes-vous sûr de vouloir retirer cet équipement de votre liste d'achats ?",
      confirmText: "Retirer",
      variant: "danger",
      onConfirm: async () => {
        if (!user) return;
        try {
          await radarService.remove(id, target?.image_url);
          toast({ message: "Élément retiré de la liste d'achats." });
          await loadRadarItems(user.id);
        } catch (error) {
          toast({
            message: translateSupabaseError(error, "Erreur lors de la suppression."),
            type: "error",
          });
        }
      },
    });
  };

  const handleBuy = (item: Item) => {
    confirm({
      title: "Équipement acheté ?",
      message: `Transférer "${item.name}" dans votre Inventaire personnel ?`,
      confirmText: "Oui, transférer",
      variant: "primary",
      onConfirm: async () => {
        if (!user) return;
        try {
          await radarService.transferToInventory(user.id, item);
          toast({ message: "Équipement transféré dans votre inventaire !", type: "success" });
          await loadRadarItems(user.id);
        } catch (err) {
          toast({
            message: translateSupabaseError(err, "Erreur lors du transfert."),
            type: "error",
          });
        }
      },
    });
  };

  const filteredItems = useMemo(
    () => items.filter((item) => matchesItemSearch(item, searchQuery)),
    [items, searchQuery]
  );

  const metrics = useMemo(() => {
    let totalBudget = 0;
    let totalWeight = 0;
    for (const item of filteredItems) {
      const qty = Math.max(1, item.quantity || 1);
      totalBudget += (item.price ?? 0) * qty;
      totalWeight += (item.weight || 0) * qty;
    }
    return { totalBudget, totalWeight };
  }, [filteredItems]);

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto flex flex-col min-h-screen">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6">
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-3 mb-2">
            <RadarIcon className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
              Achats
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-base sm:text-lg">
            Repérez, comparez et planifiez vos prochains investissements.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-5 bg-[var(--surface-color)] border border-[var(--border-color)] px-4 py-3 rounded-2xl tabular-nums self-start md:self-auto">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Poids cible
              </span>
              <span className="text-base sm:text-lg font-black text-[var(--text-color)]">
                {formatWeight(metrics.totalWeight)}
              </span>
            </div>
            <div className="w-px h-7 bg-[var(--border-color)]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Budget cible
              </span>
              <span className="text-base sm:text-lg font-black text-[var(--color-primary)]">
                {metrics.totalBudget.toFixed(0)} {preferredCurrency}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* CONTROLS & COLLAPSIBLE BRANDS */}
      <div className="flex flex-col gap-3 mb-8">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-grow w-full sm:w-auto">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={19} className="text-[var(--text-muted)]" />
            </div>
            <input
              type="search"
              aria-label="Rechercher dans la liste d'achats"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher dans vos futurs achats..."
              className="w-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] rounded-full pl-11 pr-10 h-12 placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-all text-base sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-color)]"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowBrands(!showBrands)}
            className="flex items-center justify-center gap-2 px-4 h-12 rounded-full bg-[var(--surface-color)] border border-[var(--border-color)] text-sm font-semibold text-[var(--text-color)] hover:border-[var(--color-primary)] transition-colors shrink-0"
          >
            <Compass size={17} className="text-[var(--color-primary)]" />
            <span>Marques ({BRANDS_DIRECTORY.length})</span>
            <ChevronDown
              size={15}
              className={`transition-transform duration-200 ${showBrands ? "rotate-180" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setIsModalOpen(true);
            }}
            className="flex flex-grow sm:flex-grow-0 items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 h-12 rounded-full font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-[var(--color-primary)]/20 shrink-0"
          >
            <Plus size={19} />
            <span>Ajouter</span>
          </button>
        </div>

        {showBrands && (
          <div
            data-no-swipe
            className="p-4 rounded-3xl bg-[var(--surface-color)]/60 border border-[var(--border-color)] pp-popover-in"
          >
            <div className="flex overflow-x-auto overflow-y-hidden items-end gap-3 pb-2">
              {BRANDS_DIRECTORY.map((brand) => (
                <BrandCard key={brand.name} brand={brand} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ITEMS GRID */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 flex-grow">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--color-primary)] mb-4" />
          <p className="text-[var(--text-muted)] text-sm font-medium">Chargement des achats...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<RadarIcon size={40} className="stroke-[1.5]" />}
          title={items.length === 0 ? "Aucune cible repérée" : "Aucun résultat"}
          description={
            items.length === 0
              ? "Ajoutez ici vos prochains équipements (tente, duvet, réchaud...) pour comparer prix et poids avant d'acheter."
              : "Aucun équipement de votre liste d'achats ne correspond à cette recherche."
          }
          action={
            items.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-bold text-sm shadow-lg shadow-[var(--color-primary)]/20 hover:brightness-110 transition-all"
              >
                <Plus size={18} /> Ajouter un futur achat
              </button>
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] font-semibold text-sm hover:border-[var(--color-primary)] transition-all"
              >
                Effacer la recherche
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          <AnimatePresence>
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.2 }}
              >
                <ItemCard
                  item={item}
                  onEdit={() => {
                    setEditingItem(item);
                    setIsModalOpen(true);
                  }}
                  onDelete={() => handleDelete(item.id)}
                  onBuy={() => handleBuy(item)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <ItemModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        initialData={editingItem}
      />
    </div>
  );
}
