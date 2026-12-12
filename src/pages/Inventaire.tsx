import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownAZ,
  Box,
  Download,
  Edit2,
  ExternalLink,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  Upload,
  Weight,
  X,
} from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { ItemCard } from "../components/ItemCard";
import { ItemModal } from "../components/ItemModal";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { exportInventoryToCsv, parseInventoryCsv } from "../lib/csv";
import { getCategoryIcon } from "../lib/icons";
import { formatWeight, matchesItemSearch, sanitizeExternalUrl } from "../lib/packMetrics";
import { inventoryService } from "../services/api";
import { CATEGORIES, type Category, type Item, type ItemDraft } from "../types";

export default function Inventaire() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<Category | "Tous">("Tous");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<
    "name" | "weight-asc" | "weight-desc" | "price-asc" | "price-desc"
  >("name");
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
    if (user?.id) {
      void loadItems(user.id);
    }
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

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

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
      console.error(err);
      toast({
        message: translateSupabaseError(err, "Erreur de lecture du fichier CSV."),
        type: "error",
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesSearch = matchesItemSearch(item, searchQuery);
        const matchesCategory = selectedCategory === "Tous" || item.category === selectedCategory;
        return matchesSearch && matchesCategory;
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

  const changeViewMode = (next: "grid" | "table") => {
    setViewMode(next);
    localStorage.setItem("peakpacker_inventory_view", next);
  };

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col">
      {/* HEADER */}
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

        {/* Synthèse visible sur mobile et desktop */}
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

      {/* BARRE DE CONTRÔLES */}
      <div className="flex flex-col mb-8 relative gap-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          {/* Recherche multi-champs */}
          <div className="relative flex-grow w-full sm:w-auto">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={19} className="text-[var(--text-muted)]" />
            </div>
            <input
              type="search"
              aria-label="Rechercher un équipement par nom, marque ou note"
              className="w-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] rounded-full pl-11 pr-10 h-12 placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-all text-base sm:text-sm"
              placeholder="Rechercher (nom, marque MSR, notes...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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

          {/* Switch Grille / Tableau */}
          <div className="flex items-center bg-[var(--surface-color)] border border-[var(--border-color)] p-1 rounded-full h-12 shrink-0">
            <button
              type="button"
              onClick={() => changeViewMode("grid")}
              aria-label="Affichage en grille"
              title="Grille de cartes"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                viewMode === "grid"
                  ? "bg-[var(--bg-color)] text-[var(--color-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
              }`}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              onClick={() => changeViewMode("table")}
              aria-label="Affichage en tableau compact"
              title="Tableau compact"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                viewMode === "table"
                  ? "bg-[var(--bg-color)] text-[var(--color-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
              }`}
            >
              <List size={18} />
            </button>
          </div>

          {/* Bouton Filtres */}
          <button
            type="button"
            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
            className={`flex flex-shrink-0 items-center justify-center gap-2 px-4 h-12 rounded-full border transition-all font-semibold text-sm ${
              isFiltersOpen || selectedCategory !== "Tous" || sortBy !== "name"
                ? "bg-[var(--text-color)] text-[var(--bg-color)] border-transparent shadow-md"
                : "bg-[var(--surface-color)] text-[var(--text-color)] border-[var(--border-color)] hover:border-[var(--text-muted)]"
            }`}
          >
            <SlidersHorizontal size={18} />
            <span className="hidden sm:inline">Filtres</span>
          </button>

          {/* Import / Export accessibles sur mobile (dans la barre ou les filtres) */}
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Importer un fichier CSV"
              title="Importer (CSV)"
              className="flex items-center justify-center w-12 h-12 bg-[var(--surface-color)] border border-[var(--border-color)] rounded-full text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
            >
              <Upload size={18} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              aria-label="Exporter l'inventaire en CSV"
              title="Exporter (CSV)"
              className="flex items-center justify-center w-12 h-12 bg-[var(--surface-color)] border border-[var(--border-color)] rounded-full text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
            >
              <Download size={18} />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleImport}
            />
          </div>

          {/* Bouton Ajouter */}
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              setIsModalOpen(true);
            }}
            className="flex flex-grow sm:flex-grow-0 flex-shrink-0 items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 h-12 rounded-full font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-[var(--color-primary)]/20 whitespace-nowrap"
          >
            <Plus size={19} />
            <span>Ajouter</span>
          </button>
        </div>

        {/* Zone Filtres & Tri */}
        {isFiltersOpen && (
          <div className="p-5 rounded-3xl border border-[var(--border-color)] bg-[var(--surface-color)] shadow-lg pp-popover-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                  Catégorie
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("Tous")}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                      selectedCategory === "Tous"
                        ? "bg-[var(--color-primary)] text-white border-transparent"
                        : "bg-[var(--bg-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
                    }`}
                  >
                    Tous
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                        selectedCategory === cat
                          ? "bg-[var(--color-primary)] text-white border-transparent"
                          : "bg-[var(--bg-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-3">
                  Trier par
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "name", label: "Alphabétique", icon: <ArrowDownAZ size={15} /> },
                      { id: "weight-asc", label: "Plus léger", icon: <Weight size={15} /> },
                      { id: "weight-desc", label: "Plus lourd", icon: <Weight size={15} /> },
                      { id: "price-asc", label: "Moins cher", icon: <Tag size={15} /> },
                      { id: "price-desc", label: "Plus cher", icon: <Tag size={15} /> },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                        sortBy === opt.id
                          ? "bg-[var(--text-color)] text-[var(--bg-color)] border-transparent"
                          : "bg-[var(--bg-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
                      }`}
                    >
                      {opt.icon} {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CONTENU : GRILLE OU TABLEAU COMPACT */}
      {loading ? (
        <div className="flex items-center justify-center py-20 flex-grow">
          <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<Filter size={40} className="stroke-[1.5]" />}
          title="Aucun équipement trouvé"
          description="Essayez de modifier vos filtres ou d'ajouter une nouvelle pièce d'équipement."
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
        <div
          data-no-swipe
          className="bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl overflow-x-auto shadow-sm mb-20"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border-color)] text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-3.5 px-4 font-bold">Équipement</th>
                <th className="py-3.5 px-4 font-bold hidden sm:table-cell">Catégorie</th>
                <th className="py-3.5 px-4 font-bold text-right">Qté</th>
                <th className="py-3.5 px-4 font-bold text-right">Poids unit.</th>
                <th className="py-3.5 px-4 font-bold text-right hidden md:table-cell">Prix</th>
                <th className="py-3.5 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {filteredItems.map((item) => {
                const safeUrl = sanitizeExternalUrl(item.url);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-[var(--bg-color)]/60 transition-colors group"
                  >
                    <td className="py-3 px-4">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--text-color)]">
                            {item.name}
                          </span>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Ouvrir le lien de ${item.name}`}
                              className="text-[var(--text-muted)] hover:text-[var(--color-primary)]"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                          {item.brand && <span className="font-semibold">{item.brand}</span>}
                          {item.brand && item.notes && <span>•</span>}
                          {item.notes && <span className="truncate max-w-[240px]">{item.notes}</span>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-color)] border border-[var(--border-color)]">
                        {getCategoryIcon(item.category)}
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      x{item.quantity}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[var(--text-color)] tabular-nums">
                      {item.weight} g
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--text-muted)] tabular-nums hidden md:table-cell">
                      {(item.price ?? 0) > 0
                        ? `${item.price} ${item.currency || preferredCurrency}`
                        : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingItem(item);
                            setIsModalOpen(true);
                          }}
                          aria-label={`Modifier ${item.name}`}
                          className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-color)] transition-colors"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Supprimer ${item.name}`}
                          className="p-2 rounded-full text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
