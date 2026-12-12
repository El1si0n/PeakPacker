import { useMemo, useState } from "react";
import {
  ArrowDownAZ,
  Filter,
  PackagePlus,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Weight,
  X,
} from "lucide-react";
import { getCategoryIcon } from "../../lib/icons";
import { formatWeight, matchesItemSearch, sanitizeExternalUrl } from "../../lib/packMetrics";
import { CATEGORIES, type Category, type Item, type PackItem } from "../../types";
import { Modal } from "../Modal";

interface AddFromInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventoryItems: ReadonlyArray<Item>;
  existingPackItems: ReadonlyArray<PackItem>;
  validUserIds: ReadonlyArray<string>;
  showOwnerName: boolean;
  getUserDisplayName: (userId?: string) => string;
  onAddItem: (item: Item) => void;
}

export function AddFromInventoryModal({
  isOpen,
  onClose,
  inventoryItems,
  existingPackItems,
  validUserIds,
  showOwnerName,
  getUserDisplayName,
  onAddItem,
}: AddFromInventoryModalProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category | "Tous">("Tous");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<
    "name" | "weight-asc" | "weight-desc" | "price-asc" | "price-desc"
  >("name");

  const filteredItems = useMemo(() => {
    const existingIds = new Set(existingPackItems.map((pi) => pi.item.id));
    return inventoryItems
      .filter((item) => {
        if (item.user_id && validUserIds.length > 0 && !validUserIds.includes(item.user_id)) {
          return false;
        }
        if (existingIds.has(item.id)) return false;
        const matchesCat = category === "Tous" || item.category === category;
        return matchesCat && matchesItemSearch(item, search);
      })
      .sort((a, b) => {
        if (sortBy === "weight-asc") return a.weight - b.weight;
        if (sortBy === "weight-desc") return b.weight - a.weight;
        if (sortBy === "price-asc") return (a.price ?? 0) - (b.price ?? 0);
        if (sortBy === "price-desc") return (b.price ?? 0) - (a.price ?? 0);
        return a.name.localeCompare(b.name);
      });
  }, [inventoryItems, existingPackItems, validUserIds, category, search, sortBy]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="add-pack-item-title"
      maxWidthClass="max-w-2xl px-0 sm:px-4"
      panelClassName="h-[100dvh] sm:h-auto sm:max-h-[85vh] rounded-none sm:rounded-3xl !bg-[var(--bg-color)]"
    >
      {/* Header */}
      <div className="p-5 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--surface-color)] shrink-0">
        <h2
          id="add-pack-item-title"
          className="text-xl sm:text-2xl font-bold text-[var(--text-color)] tracking-tight flex items-center gap-3"
        >
          <PackagePlus size={24} className="text-[var(--color-primary)] shrink-0" />
          {showOwnerName ? "Ajouter depuis le pot commun" : "Ajouter depuis l'inventaire"}
        </h2>
        <button
          type="button"
          aria-label="Fermer la fenêtre"
          onClick={onClose}
          className="p-2 rounded-full hover:bg-[var(--border-color)] text-[var(--text-muted)] transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-[var(--border-color)] bg-[var(--bg-color)] flex flex-col gap-3 shrink-0">
        <div className="flex flex-row gap-2.5">
          <div className="relative flex-grow">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search size={18} className="text-[var(--text-muted)]" />
            </div>
            <input
              type="search"
              aria-label="Rechercher un équipement à ajouter"
              className="w-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] rounded-full pl-11 pr-4 h-11 placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-all text-base sm:text-sm"
              placeholder="Rechercher par nom ou marque..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => setIsFiltersOpen(!isFiltersOpen)}
            className={`flex flex-shrink-0 items-center justify-center gap-2 px-4 h-11 rounded-full border transition-all text-sm font-semibold ${
              isFiltersOpen || category !== "Tous" || sortBy !== "name"
                ? "bg-[var(--text-color)] text-[var(--bg-color)] border-transparent shadow-md"
                : "bg-[var(--surface-color)] text-[var(--text-color)] border-[var(--border-color)] hover:border-[var(--text-muted)]"
            }`}
          >
            <SlidersHorizontal size={17} />
            <span className="hidden sm:inline">Filtres</span>
          </button>
        </div>

        {isFiltersOpen && (
          <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-color)] pp-popover-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  Catégorie
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategory("Tous")}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                      category === "Tous"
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
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                        category === cat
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
                <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  Trier par
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "name", label: "Alpha", icon: <ArrowDownAZ size={13} /> },
                      { id: "weight-asc", label: "+ Léger", icon: <Weight size={13} /> },
                      { id: "weight-desc", label: "+ Lourd", icon: <Weight size={13} /> },
                      { id: "price-asc", label: "- Cher", icon: <Tag size={13} /> },
                      { id: "price-desc", label: "+ Cher", icon: <Tag size={13} /> },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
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

      {/* Item List */}
      <div className="overflow-y-auto p-4 flex flex-col gap-2.5 flex-grow">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => {
            const safeImg = sanitizeExternalUrl(item.image_url);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 border border-[var(--border-color)] rounded-2xl hover:border-[var(--color-primary)]/50 transition-colors bg-[var(--surface-color)]/50 gap-3 tabular-nums"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-11 h-11 rounded-xl bg-[var(--bg-color)] border border-[var(--border-color)] flex items-center justify-center overflow-hidden flex-shrink-0">
                    {safeImg ? (
                      <img src={safeImg} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-[var(--text-muted)]">{getCategoryIcon(item.category)}</div>
                    )}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-[var(--text-color)] text-sm truncate">
                      {item.name}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] font-medium truncate">
                      {item.brand ? `${item.brand} • ` : ""}
                      {item.category} • {formatWeight(item.weight)}
                      {showOwnerName && ` • ${getUserDisplayName(item.user_id)}`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onAddItem(item)}
                  className="px-4 py-2 bg-[var(--text-color)] text-[var(--bg-color)] rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center hover:opacity-85 transition-opacity shadow-sm shrink-0"
                >
                  <Plus size={15} className="mr-1" />
                  Ajouter
                </button>
              </div>
            );
          })
        ) : (
          <div className="py-12 flex flex-col items-center justify-center text-[var(--text-muted)] text-center">
            <Filter size={32} className="mb-3 opacity-20" />
            <p className="text-sm font-medium">Aucun équipement disponible à ajouter.</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
