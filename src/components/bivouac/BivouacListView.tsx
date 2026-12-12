import { Calendar, Plus, Search, Star, Tent, X } from "lucide-react";
import { formatSpotDate, sanitizeExternalUrl } from "../../lib/packMetrics";
import type { BivouacLog } from "../../types";
import { EmptyState } from "../EmptyState";
import { WeatherIcon } from "./WeatherIcon";

interface BivouacListViewProps {
  logs: BivouacLog[];
  filteredLogs: BivouacLog[];
  searchQuery: string;
  onSearchChange: (next: string) => void;
  onSelectSpot: (spotId: string) => void;
  onAddSpot: () => void;
}

export function BivouacListView({
  logs,
  filteredLogs,
  searchQuery,
  onSearchChange,
  onSelectSpot,
  onAddSpot,
}: BivouacListViewProps) {
  return (
    <div className="flex flex-col gap-5 flex-grow">
      {logs.length > 0 && (
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="search"
            aria-label="Rechercher un spot de bivouac"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher un lieu, compagnon ou souvenir..."
            className="w-full bg-[var(--surface-color)] border border-[var(--border-color)] rounded-full pl-11 pr-10 h-12 text-base sm:text-sm text-[var(--text-color)] outline-none focus:border-[var(--color-primary)]"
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
      )}

      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={<Tent size={44} />}
          title={logs.length === 0 ? "Aucun bivouac enregistré" : "Aucun spot trouvé"}
          description={
            logs.length === 0
              ? "Touchez un point sur la carte ou cliquez sur « Ajouter un spot » pour documenter votre première nuit en montagne."
              : "Aucun bivouac ne correspond à votre recherche."
          }
          action={
            logs.length === 0 ? (
              <button
                type="button"
                onClick={onAddSpot}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--color-primary)] text-white font-bold text-sm shadow-lg shadow-[var(--color-primary)]/20 hover:brightness-110 transition-all"
              >
                <Plus size={18} /> Ajouter mon premier bivouac
              </button>
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] font-semibold text-sm hover:border-[var(--color-primary)] transition-all"
              >
                Effacer la recherche
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-16">
          {filteredLogs.map((spot) => {
            const safeImg = sanitizeExternalUrl(spot.image_url);
            return (
              <article
                key={spot.id}
                onClick={() => onSelectSpot(spot.id)}
                className="cursor-pointer bg-[var(--surface-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)]/50 rounded-3xl overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col"
              >
                {safeImg && (
                  <div className="h-44 w-full overflow-hidden bg-[var(--bg-color)]">
                    <img
                      src={safeImg}
                      alt={spot.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5 flex flex-col gap-3 flex-grow">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold text-lg text-[var(--text-color)] leading-snug">
                      {spot.title}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500 bg-amber-500/12 px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                      <Star size={13} fill="currentColor" /> {spot.rating}/5
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} /> {formatSpotDate(spot.date)}
                    </span>
                    <span>•</span>
                    <span className="text-[var(--color-primary)]">
                      <WeatherIcon weather={spot.weather} />
                    </span>
                    <span className="font-mono tabular-nums ml-auto">
                      {spot.lat.toFixed(3)}, {spot.lng.toFixed(3)}
                    </span>
                  </div>
                  {spot.description && (
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                      {spot.description}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
