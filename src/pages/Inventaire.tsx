import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Box, Filter, Loader2, Plus } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { InventoryTable } from "../components/inventaire/InventoryTable";
import { InventoryToolbar } from "../components/inventaire/InventoryToolbar";
import { ItemCard } from "../components/ItemCard";
import { ItemModal } from "../components/ItemModal";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { exportInventoryToCsv, parseInventoryCsv } from "../lib/csv";
import { formatWeight, matchesItemSearch } from "../lib/packMetrics";
import { inventoryService } from "../services/api";
import type { Category, InventorySort, Item, ItemDraft } from "../types";

export default function Inventaire() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | "Tous">("Tous");
  const [sortBy, setSortBy] = useState<InventorySort>("name");
  const [viewMode, setViewMode] = useState<"grid" | "table">(() =>
    localStorage.getItem("peakpacker_inventory_view") === "table" ? "table" : "grid"
  );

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

  const loadItems = useCallback(async (userId: string) => {
    const cached = inventoryService.getCached(userId);
    if (cached) {
      setItems(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const freshItems = await inventoryService.fetchAll(userId);
      setItems(freshItems);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) void loadItems(user.id);
  }, [user?.id, loadItems]);

  const handleSave = async (itemData: ItemDraft) => {
    if (!user) return;
    await inventoryService.save(user.id, itemData);
    await loadItems(user.id);
  };

  const handleDelete = (id: string) => {
    const itemToDelete = items.find((i) => i.id === id);
    confirm({
      title: "Supprimer cet équipement ?",
      message: "Cette action est irréversible et retirera cet équipement de vos sacs.",
      confirmText: "Supprimer",
      variant: "danger",
      onConfirm: async () => {
        if (!user) return;
        try {
          await inventoryService.remove(id, itemToDelete?.image_url);
          toast({ message: "Équipement supprimé avec succès." });
          await loadItems(user.id);
        } catch (error) {
          toast({
            message: translateSupabaseError(error, "Erreur lors de la suppression."),
            type: "error",
          });
        }
      },
    });
  };

  const handleExport = () => {
    if (items.length === 0) {
      toast({ message: "Aucun équipement à exporter.", type: "info" });
      return;
    }
    const csvContent = exportInventoryToCsv(items);
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    const blob = new Blob([bom, csvContent], { type: "text/csv;charset=utf-8;" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = "peakpacker_inventaire.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    toast({ message: "Inventaire exporté en CSV avec succès !" });
  };

  const handleImportFile = async (file: File) => {
    if (!user) return;
    try {
      const text = await file.text();
      const parsedDrafts = parseInventoryCsv(text, preferredCurrency);
      if (parsedDrafts.length === 0) {
        toast({ message: "Le fichier ne contient aucun équipement valide.", type: "error" });
      } else {
        await inventoryService.insertMany(user.id, parsedDrafts);
        toast({ message: `${parsedDrafts.length} équipements importés avec succès !` });
        await loadItems(user.id);
      }
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Erreur de lecture du fichier CSV."),
        type: "error",
      });
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = new Map<Category, number>();
    for (const item of items) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesCat = selectedCategory === "Tous" || item.category === selectedCategory;
        return matchesCat && matchesItemSearch(item, searchQuery);
      })
      .sort((a, b) => {
        if (sortBy === "weight-asc") return a.weight - b.weight;
        if (sortBy === "weight-desc") return b.weight - a.weight;
        if (sortBy === "price-asc") return (a.price ?? 0) - (b.price ?? 0);
        if (sortBy === "price-desc") return (b.price ?? 0) - (a.price ?? 0);
        return a.name.localeCompare(b.name);
      });
  }, [items, searchQuery, selectedCategory, sortBy]);

  const summary = useMemo(() => {
    let totalWeight = 0;
    let totalValue = 0;
    let totalUnits = 0;
    for (const item of filteredItems) {
      const qty = Math.max(1, item.quantity || 1);
      totalUnits += qty;
      totalWeight += (item.weight || 0) * qty;
      totalValue += (item.price ?? 0) * qty;
    }
    return { totalWeight, totalValue, totalUnits };
  }, [filteredItems]);

  const hasActiveFilters = searchQuery.trim() !== "" || selectedCategory !== "Tous";

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6">
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-3 mb-2">
            <Box className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
              Inventaire
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-base sm:text-lg">
            Votre base de données d&apos;équipements personnelle.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-4 sm:gap-6 bg-[var(--surface-color)] border border-[var(--border-color)] px-4 py-3 rounded-2xl tabular-nums self-start md:self-auto">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Objets
              </span>
              <span className="text-base sm:text-lg font-black text-[var(--text-color)]">
                {summary.totalUnits}
              </span>
            </div>
            <div className="w-px h-7 bg-[var(--border-color)]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Masse stock
              </span>
              <span className="text-base sm:text-lg font-black text-[var(--text-color)]">
                {formatWeight(summary.totalWeight)}
              </span>
            </div>
            <div className="w-px h-7 bg-[var(--border-color)]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Valeur
              </span>
              <span className="text-base sm:text-lg font-black text-[var(--color-primary)]">
                {summary.totalValue.toFixed(0)} {preferredCurrency}
              </span>
            </div>
          </div>
        )}
      </div>

      <InventoryToolbar
        totalCount={items.length}
        categoryCounts={categoryCounts}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        sortBy={sortBy}
        onSortChange={setSortBy}
        viewMode={viewMode}
        onViewModeChange={(next) => {
          setViewMode(next);
          localStorage.setItem("peakpacker_inventory_view", next);
        }}
        onImportCsvFile={(file) => void handleImportFile(file)}
        onExportCsv={handleExport}
        onAddClick={() => {
          setEditingItem(null);
          setIsModalOpen(true);
        }}
      />

      {loading ? (
        <div className="flex items-center justify-center py-20 flex-grow">
          <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={items.length === 0 ? <Box size={44} /> : <Filter size={40} />}
          title={items.length === 0 ? "Votre inventaire est vide" : "Aucun équipement trouvé"}
          description={
            items.length === 0
              ? "Ajoutez vos premières pièces d'équipement (ou utilisez l'auto-remplissage des grandes marques outdoor) pour composer vos sacs."
              : "Aucun équipement ne correspond à votre recherche ou au filtre sélectionné."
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
                <Plus size={18} /> Ajouter mon premier équipement
              </button>
            ) : hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("Tous");
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] font-semibold text-sm hover:border-[var(--color-primary)] transition-all"
              >
                Réinitialiser les filtres
              </button>
            ) : undefined
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-20">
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
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <InventoryTable
          items={filteredItems}
          preferredCurrency={preferredCurrency}
          onEdit={(item) => {
            setEditingItem(item);
            setIsModalOpen(true);
          }}
          onDelete={handleDelete}
        />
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
