import { Calendar, Copy, MapPin, Pencil, Star, Trash2, X } from "lucide-react";
import { useUI } from "../../contexts/useUI";
import { formatSpotDate, sanitizeExternalUrl } from "../../lib/packMetrics";
import type { BivouacLog } from "../../types";
import { WeatherIcon } from "./WeatherIcon";

interface BivouacDetailPanelProps {
  log: BivouacLog;
  isFullscreen: boolean;
  onEdit: (log: BivouacLog) => void;
  onDelete: (log: BivouacLog) => void;
  onClose: () => void;
}

export function BivouacDetailPanel({
  log,
  isFullscreen,
  onEdit,
  onDelete,
  onClose,
}: BivouacDetailPanelProps) {
  const { toast } = useUI();
  const safeImg = sanitizeExternalUrl(log.image_url);
  const coordsText = `${log.lat.toFixed(4)}, ${log.lng.toFixed(4)}`;

  const handleCopyCoords = async () => {
    await navigator.clipboard.writeText(coordsText);
    toast({ message: "Coordonnées GPS copiées !", type: "success" });
  };

  return (
    <div
      className={`bg-[var(--surface-color)] border border-[var(--border-color)] shadow-xl flex flex-col overflow-y-auto scrollbar-none ${
        isFullscreen
          ? "rounded-t-3xl lg:rounded-3xl max-h-[85vh] lg:max-h-[calc(100vh-2rem)]"
          : "rounded-3xl max-h-[80vh]"
      }`}
    >
      {safeImg ? (
        <div className="h-48 relative w-full flex-shrink-0">
          <img src={safeImg} alt={log.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex items-end p-6">
            <h2 className="text-2xl font-bold text-white leading-tight pr-10">{log.title}</h2>
          </div>
          <div className="absolute top-4 right-4 flex items-center gap-1 z-10 bg-black/45 p-1.5 rounded-full backdrop-blur-md">
            <button
              type="button"
              aria-label="Modifier ce spot"
              onClick={() => onEdit(log)}
              className="hover:bg-white/20 text-white flex items-center justify-center rounded-full transition-all h-9 w-9"
            >
              <Pencil size={17} />
            </button>
            <button
              type="button"
              aria-label="Supprimer ce spot"
              onClick={() => onDelete(log)}
              className="hover:bg-red-500/80 text-white flex items-center justify-center rounded-full transition-all h-9 w-9"
            >
              <Trash2 size={17} />
            </button>
            <div className="w-px h-5 bg-white/30 mx-1" />
            <button
              type="button"
              aria-label="Fermer la fiche"
              onClick={onClose}
              className="hover:bg-white/20 text-white flex items-center justify-center rounded-full transition-all h-9 w-9"
            >
              <X size={19} />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-5 border-b border-[var(--border-color)] flex items-start justify-between flex-shrink-0 gap-4">
          <h2 className="text-2xl font-bold text-[var(--text-color)] leading-tight flex-grow pt-1">
            {log.title}
          </h2>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              aria-label="Modifier ce spot"
              onClick={() => onEdit(log)}
              className="text-[var(--text-muted)] hover:text-[var(--color-primary)] transition-all h-9 w-9 rounded-full hover:bg-[var(--bg-color)] flex items-center justify-center"
            >
              <Pencil size={17} />
            </button>
            <button
              type="button"
              aria-label="Supprimer ce spot"
              onClick={() => onDelete(log)}
              className="text-[var(--text-muted)] hover:text-red-500 transition-all h-9 w-9 rounded-full hover:bg-red-500/10 flex items-center justify-center"
            >
              <Trash2 size={17} />
            </button>
            <button
              type="button"
              aria-label="Fermer la fiche"
              onClick={onClose}
              className="text-[var(--text-color)] hover:bg-[var(--border-color)] bg-[var(--border-color)]/50 transition-all h-9 w-9 rounded-full flex items-center justify-center ml-1"
            >
              <X size={17} />
            </button>
          </div>
        </div>
      )}

      <div className="p-6 flex flex-col gap-5">
        <div className="flex flex-wrap gap-2.5 tabular-nums">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-muted)] font-medium bg-[var(--bg-color)] px-3 py-1.5 rounded-full border border-[var(--border-color)]">
            <Calendar size={15} />
            {formatSpotDate(log.date)}
          </div>
          <div className="flex items-center gap-1.5 text-sm text-[var(--color-primary)] font-bold bg-[var(--color-primary)]/10 px-3 py-1.5 rounded-full">
            <WeatherIcon weather={log.weather} />
          </div>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-amber-500 font-bold bg-amber-500/10 px-3 py-1.5 rounded-full">
            <Star size={15} fill="currentColor" />
            {log.rating} / 5
          </div>
        </div>

        {log.companions && (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Compagnons
            </h3>
            <p className="font-medium text-sm text-[var(--text-color)] bg-[var(--bg-color)] p-3 rounded-xl border border-[var(--border-color)]">
              {log.companions}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Coordonnées GPS
          </h3>
          <div className="font-mono text-sm bg-[var(--bg-color)] p-3 rounded-xl border border-[var(--border-color)] flex items-center justify-between text-[var(--text-color)] tabular-nums">
            <span className="inline-flex items-center gap-2">
              <MapPin size={15} className="text-[var(--color-primary)]" />
              {coordsText}
            </span>
            <button
              type="button"
              aria-label="Copier les coordonnées GPS"
              onClick={() => void handleCopyCoords()}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--surface-color)] transition-colors"
              title="Copier les coordonnées"
            >
              <Copy size={14} />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Journal de bord
          </h3>
          <p className="text-[var(--text-color)] leading-relaxed p-4 bg-[var(--bg-color)] rounded-xl border border-[var(--border-color)] text-sm whitespace-pre-wrap min-h-[88px]">
            {log.description || "Aucune note enregistrée pour ce bivouac."}
          </p>
        </div>
      </div>
    </div>
  );
}
