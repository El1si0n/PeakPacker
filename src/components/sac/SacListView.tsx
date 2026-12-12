import { Backpack, Loader2, Plus, Users } from "lucide-react";
import { BagIcon } from "../../lib/bagIcons";
import { calculatePackMetrics, formatWeight } from "../../lib/packMetrics";
import type { PackConfig } from "../../types";

interface SacListViewProps {
  configs: PackConfig[];
  loading: boolean;
  onCreateBag: () => void;
  onSelectBag: (bagId: string) => void;
}

export function SacListView({ configs, loading, onCreateBag, onSelectBag }: SacListViewProps) {
  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col">
      <div className="mb-8 flex flex-col items-start gap-1">
        <div className="flex items-center gap-3 mb-2">
          <Backpack className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
            Configurations
          </h1>
        </div>
        <p className="text-[var(--text-muted)] text-base sm:text-lg">
          Assemblez et optimisez vos sacs, en solo ou en équipe.
        </p>
      </div>

      {loading && configs.length === 0 ? (
        <div className="flex items-center justify-center py-20 flex-grow">
          <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <button
            type="button"
            onClick={onCreateBag}
            className="bg-transparent border-2 border-dashed border-[var(--color-primary)]/50 rounded-3xl p-5 sm:p-8 flex sm:flex-col items-center sm:justify-center cursor-pointer hover:bg-[var(--color-primary)]/5 transition-all text-[var(--color-primary)] min-h-[88px] sm:h-[230px] group gap-4 sm:gap-0"
          >
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center sm:mb-4 group-hover:scale-110 transition-transform shrink-0">
              <Plus size={28} />
            </div>
            <span className="font-bold text-lg sm:text-xl">Créer une expédition</span>
          </button>

          {configs.map((config) => {
            const cfgMetrics = calculatePackMetrics(config.items);
            const uniqueUsers = new Set(config.collaborators?.map((c) => c.user_id) ?? []);
            if (config.user_id) uniqueUsers.add(config.user_id);
            const collabCount = uniqueUsers.size;

            return (
              <button
                key={config.id}
                type="button"
                onClick={() => onSelectBag(config.id)}
                className="text-left bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl p-5 sm:p-6 flex flex-col cursor-pointer hover:border-[var(--color-primary)] hover:shadow-xl hover:shadow-[var(--color-primary)]/10 transition-all min-h-[155px] sm:h-[230px] group relative overflow-hidden tabular-nums"
              >
                <div className="absolute top-0 right-0 p-4 sm:p-6 opacity-10 transform translate-x-2 -translate-y-2 sm:translate-x-4 sm:-translate-y-4 group-hover:scale-110 group-hover:opacity-20 transition-all pointer-events-none">
                  <BagIcon
                    name={config.icon || "Backpack"}
                    className="w-16 h-16 sm:w-24 sm:h-24"
                  />
                </div>

                <h2 className="font-bold text-xl sm:text-2xl mb-1 z-10 text-[var(--text-color)] truncate pr-8 pt-1 w-full">
                  {config.name}
                </h2>

                <div className="flex items-center gap-3 z-10 mb-auto mt-1">
                  <p className="text-[var(--text-muted)] text-sm font-medium">
                    {config.items.length} équipement{config.items.length > 1 ? "s" : ""} • Base{" "}
                    {formatWeight(cfgMetrics.base)}
                  </p>
                  {collabCount > 1 && (
                    <div className="flex items-center gap-1 text-xs font-bold text-white bg-[var(--color-primary)] px-2 py-0.5 rounded-full shadow-sm">
                      <Users size={12} /> {collabCount}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-end justify-between z-10 w-full border-t border-[var(--border-color)] pt-3.5">
                  <span className="text-[var(--text-muted)] font-bold text-xs uppercase tracking-wider">
                    Sur le dos
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-[var(--color-primary)]">
                    {formatWeight(cfgMetrics.totalOnBack)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
