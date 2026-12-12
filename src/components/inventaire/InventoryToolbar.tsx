import { useRef, useState } from "react";
import {
  ArrowDownAZ,
  Download,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Tag,
  Upload,
  Weight,
  X,
} from "lucide-react";
import { getCategoryIcon } from "../../lib/icons";
import { CATEGORIES, type Category, type InventorySort } from "../../types";

interface InventoryToolbarProps {
  totalCount: number;
  categoryCounts: ReadonlyMap<Category, number>;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  selectedCategory: Category | "Tous";
  onSelectCategory: (next: Category | "Tous") => void;
  sortBy: InventorySort;
  onSortChange: (next: InventorySort) => void;
  viewMode: "grid" | "table";
  onViewModeChange: (next: "grid" | "table") => void;
  onImportCsvFile: (file: File) => void;
  onExportCsv: () => void;
  onAddClick: () => void;
}

export function InventoryToolbar({
  totalCount,
  categoryCounts,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onImportCsvFile,
  onExportCsv,
  onAddClick,
}: InventoryToolbarProps) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col mb-6 gap-3">
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <div className="relative flex-grow w-full sm:w-auto">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="search"
            aria-label="Rechercher un équipement par nom, marque ou note"
            className="w-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] rounded-full pl-11 pr-10 h-12 placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40 focus:border-[var(--color-primary)] transition-all text-base sm:text-sm"
            placeholder="Rechercher (nom, marque MSR, notes...)"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Effacer la recherche"
              onClick={() => onSearchChange("")}
              className="absolute inset-y-0 right-3 flex items-center text-[var(--text-muted)] hover:text-[var(--text-color)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center bg-[var(--surface-color)] border border-[var(--border-color)] p-1 rounded-full h-12 shrink-0">
          <button
            type="button"
            onClick={() => onViewModeChange("grid")}
            aria-label="Affichage en grille"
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
            onClick={() => onViewModeChange("table")}
            aria-label="Affichage en tableau compact"
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
              viewMode === "table"
                ? "bg-[var(--bg-color)] text-[var(--color-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
            }`}
          >
            <List size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsSortOpen(!isSortOpen)}
          className={`flex flex-shrink-0 items-center justify-center gap-2 px-4 h-12 rounded-full border transition-all font-semibold text-sm ${
            isSortOpen || sortBy !== "name"
              ? "bg-[var(--text-color)] text-[var(--bg-color)] border-transparent shadow-md"
              : "bg-[var(--surface-color)] text-[var(--text-color)] border-[var(--border-color)] hover:border-[var(--text-muted)]"
          }`}
        >
          <SlidersHorizontal size={18} />
          <span className="hidden sm:inline">Trier</span>
        </button>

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
            onClick={onExportCsv}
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
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportCsvFile(file);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
          />
        </div>

        <button
          type="button"
          onClick={onAddClick}
          className="flex flex-grow sm:flex-grow-0 flex-shrink-0 items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 h-12 rounded-full font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-[var(--color-primary)]/20 whitespace-nowrap"
        >
          <Plus size={19} />
          <span>Ajouter</span>
        </button>
      </div>

      {totalCount > 0 && (
        <div
          data-no-swipe
          className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 -mx-4 px-4 sm:mx-0 sm:px-0 tabular-nums"
        >
          <button
            type="button"
            onClick={() => onSelectCategory("Tous")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 border ${
              selectedCategory === "Tous"
                ? "bg-[var(--color-primary)] text-white border-transparent shadow-sm"
                : "bg-[var(--surface-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
            }`}
          >
            Tous ({totalCount})
          </button>
          {CATEGORIES.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat === selectedCategory ? "Tous" : cat)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 border ${
                selectedCategory === cat
                  ? "bg-[var(--color-primary)] text-white border-transparent shadow-sm"
                  : "bg-[var(--surface-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
              }`}
            >
              {getCategoryIcon(cat, selectedCategory === cat ? "text-white" : undefined)}
              {cat} ({categoryCounts.get(cat)})
            </button>
          ))}
        </div>
      )}

      {isSortOpen && (
        <div className="p-4 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-color)] shadow-md pp-popover-in flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mr-2">
            Trier par :
          </span>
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
              onClick={() => onSortChange(opt.id)}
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
      )}
    </div>
  );
}
