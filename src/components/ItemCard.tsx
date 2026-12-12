import { CheckCircle2, Edit2, ExternalLink, Tag, Trash2, Weight } from "lucide-react";
import { getCategoryIcon } from "../lib/icons";
import { sanitizeExternalUrl } from "../lib/packMetrics";
import type { Item } from "../types";
import { BrandBadge } from "./BrandBadge";

export function ItemCard({
  item,
  onEdit,
  onDelete,
  onBuy,
}: {
  item: Item;
  onEdit?: () => void;
  onDelete?: () => void;
  onBuy?: () => void;
}) {
  const defaultCurrency =
    typeof window !== "undefined" ? localStorage.getItem("preferred_devise") || "€" : "€";
  const displayCurrency = item.currency || defaultCurrency;
  const safeUrl = sanitizeExternalUrl(item.url);
  const safeImageUrl = sanitizeExternalUrl(item.image_url);

  return (
    <article className="group flex flex-col bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl overflow-hidden hover:border-[var(--color-primary)]/45 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 ease-out h-full">
      {/* Image container */}
      <div className="h-44 bg-[var(--surface-color)] relative flex items-center justify-center overflow-hidden">
        {safeImageUrl ? (
          <img
            src={safeImageUrl}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="text-[var(--text-muted)] opacity-[0.15] transform scale-[4.5]">
            {getCategoryIcon(item.category)}
          </div>
        )}

        {/* Badge catégorie en haut à gauche */}
        <div className="absolute top-3 left-3 flex gap-2 z-10">
          <span className="bg-[var(--bg-color)]/90 backdrop-blur-md text-[var(--text-color)] text-xs font-semibold px-3 py-1.5 rounded-full border border-[var(--border-color)] shadow-sm flex items-center gap-1.5">
            {getCategoryIcon(item.category)}
            {item.category}
          </span>
        </div>

        {/* Badge Marque en bas à gauche */}
        <BrandBadge brandName={item.brand ?? undefined} />

        {/* Boutons d'action en haut à droite (cibles tactiles agrandies) */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
          {item.quantity > 1 && (
            <span className="bg-[var(--bg-color)]/90 backdrop-blur-md text-[var(--text-color)] text-xs px-2.5 py-1.5 rounded-full font-bold shadow-sm border border-[var(--border-color)] tabular-nums">
              x{item.quantity}
            </span>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Modifier ${item.name}`}
              title="Modifier"
              className="w-9 h-9 flex items-center justify-center bg-[var(--bg-color)]/90 backdrop-blur-md rounded-full text-[var(--text-color)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all shadow-sm border border-[var(--border-color)]"
            >
              <Edit2 size={15} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Supprimer ${item.name}`}
              title="Supprimer"
              className="w-9 h-9 flex items-center justify-center bg-[var(--bg-color)]/90 backdrop-blur-md rounded-full text-[var(--text-color)] hover:text-red-500 hover:border-red-500 transition-all shadow-sm border border-[var(--border-color)]"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow">
        <div className="flex justify-between items-start gap-2 mb-2">
          {safeUrl ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-base sm:text-lg leading-snug tracking-tight text-[var(--text-color)] hover:text-[var(--color-primary)] transition-colors underline decoration-[var(--border-color)] hover:decoration-[var(--color-primary)] underline-offset-4"
            >
              {item.name}
            </a>
          ) : (
            <h3 className="font-semibold text-base sm:text-lg leading-snug tracking-tight text-[var(--text-color)]">
              {item.name}
            </h3>
          )}
          {safeUrl && (
            <span className="text-[var(--text-muted)] mt-1 opacity-50 shrink-0" aria-hidden="true">
              <ExternalLink size={15} />
            </span>
          )}
        </div>

        {item.notes && (
          <p className="text-xs text-[var(--text-muted)] line-clamp-2 mb-3 leading-relaxed">
            {item.notes}
          </p>
        )}

        {/* Footer actions / metrics */}
        <div className="mt-auto pt-3.5 border-t border-[var(--border-color)] flex items-center justify-between gap-3 text-sm tabular-nums">
          <div className="flex items-center gap-3.5 flex-wrap">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--text-color)]">
              <Weight size={15} className="text-[var(--color-primary)]" />
              <span>
                {item.weight} <span className="text-[var(--text-muted)] font-normal">g</span>
              </span>
            </div>
            {(item.price ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 text-[var(--text-color)] font-medium">
                <Tag size={15} className="text-[var(--text-muted)]" />
                <span>
                  {item.price}{" "}
                  <span className="text-[var(--text-muted)] font-normal">{displayCurrency}</span>
                </span>
              </div>
            )}
          </div>

          {onBuy && (
            <button
              type="button"
              onClick={onBuy}
              className="flex items-center gap-1.5 bg-[var(--color-primary)] text-white px-3 py-1.5 rounded-xl text-xs font-bold hover:brightness-110 shadow-sm active:scale-95 transition-all flex-shrink-0"
            >
              <CheckCircle2 size={14} />
              <span>Acheté</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
