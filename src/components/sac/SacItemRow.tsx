import { Droplet, Minus, Plus, Shirt, Trash2 } from "lucide-react";
import { getCategoryIcon } from "../../lib/icons";
import { formatWeight, sanitizeExternalUrl } from "../../lib/packMetrics";
import type { BagCollaborator, PackItem } from "../../types";

interface SacItemRowProps {
  packItem: PackItem;
  collaborators: BagCollaborator[];
  bagOwnerId?: string;
  showCarrierSelect: boolean;
  getUserDisplayName: (userId?: string, fallbackEmail?: string | null) => string;
  onToggleModifier: (bagItemId: string, field: "isConsumable" | "isWorn") => void;
  onUpdateQuantity: (bagItemId: string, delta: number) => void;
  onUpdateAssignedTo: (bagItemId: string, newUserId: string) => void;
  onRemoveItem: (bagItemId: string) => void;
}

export function SacItemRow({
  packItem: pi,
  collaborators,
  bagOwnerId,
  showCarrierSelect,
  getUserDisplayName,
  onToggleModifier,
  onUpdateQuantity,
  onUpdateAssignedTo,
  onRemoveItem,
}: SacItemRowProps) {
  const totalItemWeight = (pi.item?.weight ?? 0) * pi.quantity;
  const safeImg = sanitizeExternalUrl(pi.item?.image_url);

  return (
    <div
      className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-3.5 py-3 bg-[var(--bg-color)] rounded-2xl border border-[var(--border-color)] transition-all ${
        pi.isWorn ? "opacity-80" : ""
      }`}
    >
      {/* Nom & miniature */}
      <div className="flex items-center gap-3 overflow-hidden flex-grow min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[var(--surface-color)] border border-[var(--border-color)] flex-shrink-0 flex items-center justify-center overflow-hidden">
          {safeImg ? (
            <img src={safeImg} alt={pi.item.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-[var(--text-muted)] scale-90">
              {getCategoryIcon(pi.item.category)}
            </span>
          )}
        </div>
        <div className="flex flex-col min-w-0">
          <p
            className="font-bold text-sm sm:text-base truncate text-[var(--text-color)]"
            title={pi.item.name}
          >
            {pi.item.name}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
            {pi.item.brand && <span>{pi.item.brand}</span>}
            {collaborators.length > 1 && (
              <span className="font-semibold">
                • Propriétaire : {getUserDisplayName(pi.item.user_id)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Contrôles : Modificateurs universels + Assignation + Poids + Qté */}
      <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-2.5 lg:pt-0 border-t lg:border-0 border-[var(--border-color)] w-full lg:w-auto shrink-0 tabular-nums">
        <div className="flex items-center gap-1.5 mr-auto lg:mr-2">
          <button
            type="button"
            onClick={() => onToggleModifier(pi.id, "isConsumable")}
            aria-pressed={pi.isConsumable}
            aria-label="Marquer comme consommable"
            title="Consommable (eau, gaz, nourriture — exclu du Poids de Base)"
            className={`h-9 px-2.5 flex items-center gap-1 rounded-full text-xs font-semibold transition-colors border ${
              pi.isConsumable
                ? "bg-blue-500/15 border-blue-500 text-blue-500"
                : "bg-[var(--surface-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
            }`}
          >
            <Droplet size={14} />
            <span>Conso</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleModifier(pi.id, "isWorn")}
            aria-pressed={pi.isWorn}
            aria-label="Marquer comme porté sur soi"
            title="Porté sur soi (chaussures, vêtements, bâtons — exclu du poids du sac)"
            className={`h-9 px-2.5 flex items-center gap-1 rounded-full text-xs font-semibold transition-colors border ${
              pi.isWorn
                ? "bg-emerald-500/15 border-emerald-500 text-emerald-500"
                : "bg-[var(--surface-color)] border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)]"
            }`}
          >
            <Shirt size={14} />
            <span>Porté</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {showCarrierSelect && (
            <select
              aria-label="Assigner le porteur"
              value={pi.assigned_to || bagOwnerId || ""}
              onChange={(e) => onUpdateAssignedTo(pi.id, e.target.value)}
              className="bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--color-primary)] font-bold text-xs rounded-full px-2.5 py-1.5 outline-none cursor-pointer max-w-[110px] truncate"
              title="Qui porte cet équipement ?"
            >
              {collaborators.map((c) => (
                <option key={c.user_id} value={c.user_id}>
                  {getUserDisplayName(c.user_id, c.email)}
                </option>
              ))}
            </select>
          )}

          <div
            className={`font-bold text-sm min-w-[56px] text-right ${
              pi.isWorn ? "text-[var(--text-muted)] line-through" : "text-[var(--text-color)]"
            }`}
          >
            {formatWeight(totalItemWeight)}
          </div>

          <div className="flex items-center bg-[var(--surface-color)] border border-[var(--border-color)] rounded-full p-1 flex-shrink-0">
            <button
              type="button"
              aria-label="Diminuer la quantité"
              onClick={() => onUpdateQuantity(pi.id, -1)}
              className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--bg-color)] text-[var(--text-muted)] hover:text-[var(--text-color)] transition-all disabled:opacity-30"
              disabled={pi.quantity <= 1}
            >
              <Minus size={13} />
            </button>
            <span className="w-5 text-center font-bold text-xs select-none">{pi.quantity}</span>
            <button
              type="button"
              aria-label="Augmenter la quantité"
              onClick={() => onUpdateQuantity(pi.id, 1)}
              className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--bg-color)] text-[var(--text-muted)] hover:text-[var(--text-color)] transition-all"
            >
              <Plus size={13} />
            </button>
          </div>

          <button
            type="button"
            aria-label={`Retirer ${pi.item.name} du sac`}
            onClick={() => onRemoveItem(pi.id)}
            className="flex-shrink-0 p-2 text-[var(--text-muted)] rounded-full hover:bg-red-500/10 hover:text-red-500 transition-all"
            title="Retirer du sac"
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
