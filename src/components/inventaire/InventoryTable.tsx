import { Edit2, ExternalLink, Trash2 } from "lucide-react";
import { getCategoryIcon } from "../../lib/icons";
import { sanitizeExternalUrl } from "../../lib/packMetrics";
import type { Item } from "../../types";

interface InventoryTableProps {
  items: ReadonlyArray<Item>;
  preferredCurrency: string;
  onEdit: (item: Item) => void;
  onDelete: (id: string) => void;
}

export function InventoryTable({
  items,
  preferredCurrency,
  onEdit,
  onDelete,
}: InventoryTableProps) {
  return (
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
          {items.map((item) => {
            const safeUrl = sanitizeExternalUrl(item.url);
            return (
              <tr key={item.id} className="hover:bg-[var(--bg-color)]/60 transition-colors group">
                <td className="py-3 px-4">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--text-color)]">{item.name}</span>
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
                      onClick={() => onEdit(item)}
                      aria-label={`Modifier ${item.name}`}
                      className="p-2 rounded-full text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--bg-color)] transition-colors"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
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
  );
}
