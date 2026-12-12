import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, ChevronDown, GripVertical, PackagePlus, Trash2 } from "lucide-react";
import { BagIcon } from "../../lib/bagIcons";
import type { BagSummaryForChecklist, Task } from "../../types";

export function SortableTaskItem({
  task,
  autoFocus,
  toggleTask,
  removeTask,
  updateText,
}: {
  task: Task;
  autoFocus?: boolean;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  updateText: (id: string, text: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [task.text]);

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between p-3 sm:px-4 group transition-colors print:p-2 print:border-b print:border-gray-200 ${
        !task.text ? "print:hidden" : ""
      } ${
        task.completed
          ? "bg-[var(--bg-color)]/35 print:bg-transparent"
          : "bg-[var(--surface-color)] hover:bg-[var(--bg-color)] print:bg-transparent"
      } ${
        isDragging
          ? "shadow-xl opacity-85 border border-[var(--color-primary)] rounded-xl print:shadow-none print:border-none"
          : ""
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 flex-grow overflow-hidden w-full">
        <button
          type="button"
          aria-label="Réordonner la tâche"
          {...attributes}
          {...listeners}
          className="touch-none cursor-grab active:cursor-grabbing p-1.5 mt-0.5 sm:mt-0 text-[var(--text-muted)] hover:text-[var(--text-color)] opacity-50 hover:opacity-100 transition-opacity flex-shrink-0 print:hidden"
        >
          <GripVertical size={18} />
        </button>

        <button
          type="button"
          role="checkbox"
          aria-checked={task.completed}
          aria-label={task.text ? `Cocher ${task.text}` : "Cocher la tâche"}
          onClick={() => toggleTask(task.id)}
          className={`flex-shrink-0 w-6 h-6 mt-1 sm:mt-0 rounded-full border-2 flex items-center justify-center transition-all print:rounded-md print:border-gray-400 print:text-black ${
            task.completed
              ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-sm shadow-[var(--color-primary)]/30 print:bg-gray-200 print:text-black print:border-gray-400 print:shadow-none"
              : "border-[var(--text-muted)] text-transparent group-hover:border-[var(--color-primary)]"
          }`}
        >
          <Check size={14} strokeWidth={3} className={task.completed ? "print:block" : "print:hidden"} />
        </button>

        <textarea
          ref={textareaRef}
          aria-label="Texte de la tâche"
          value={task.text}
          onChange={(e) => updateText(task.id, e.target.value)}
          rows={1}
          placeholder="Nouvelle tâche..."
          className={`field-sizing-content w-full font-medium text-base sm:text-[15px] bg-transparent border-none outline-none focus:ring-0 px-1 py-1 resize-none overflow-hidden transition-colors print:text-black print:p-0 ${
            task.completed
              ? "text-[var(--text-muted)] line-through print:text-gray-500"
              : "text-[var(--text-color)]"
          }`}
        />
      </div>

      <button
        type="button"
        aria-label="Supprimer la tâche"
        onClick={() => removeTask(task.id)}
        className="flex-shrink-0 ml-2 p-2 text-[var(--text-muted)] rounded-xl opacity-100 lg:opacity-0 lg:group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition-all focus:opacity-100 print:hidden"
        title="Supprimer"
      >
        <Trash2 size={18} />
      </button>
    </div>
  );
}

export function CircularProgress({ percent, colorClass }: { percent: number; colorClass: string }) {
  return (
    <div className="relative flex items-center justify-center w-8 h-8" aria-hidden="true">
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx="16"
          cy="16"
          r="14"
          stroke="currentColor"
          strokeWidth="3"
          fill="transparent"
          className="text-[var(--border-color)]"
        />
        <circle
          cx="16"
          cy="16"
          r="14"
          stroke="currentColor"
          strokeWidth="3"
          fill="transparent"
          strokeDasharray="87.96"
          strokeDashoffset={87.96 - (87.96 * percent) / 100}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-500 ease-out`}
        />
      </svg>
    </div>
  );
}

export function BagSelector({
  bags,
  selectedBagName,
  onSelect,
}: {
  bags: ReadonlyArray<BagSummaryForChecklist>;
  selectedBagName: string | null;
  onSelect: (bag: BagSummaryForChecklist) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between gap-1.5 bg-[var(--bg-color)] border border-[var(--border-color)] text-xs sm:text-sm font-semibold text-[var(--text-color)] px-3 sm:px-4 h-9 rounded-full hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus:outline-none transition-all shadow-sm group max-w-[160px] sm:max-w-[220px]"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <PackagePlus
            size={15}
            className={`flex-shrink-0 group-hover:text-[var(--color-primary)] transition-colors ${
              selectedBagName ? "text-[var(--color-primary)]" : "text-[var(--text-muted)]"
            }`}
          />
          <span className="truncate">{selectedBagName || "Importer un sac"}</span>
        </div>
        <ChevronDown
          size={14}
          className={`flex-shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />}

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-[var(--surface-color)] border border-[var(--border-color)] rounded-2xl shadow-xl overflow-hidden z-50 pp-popover-in">
          <div className="max-h-64 overflow-y-auto">
            {bags.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  onSelect(b);
                  setIsOpen(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-[var(--bg-color)] hover:text-[var(--color-primary)] transition-colors flex items-center gap-3 text-sm font-medium text-[var(--text-color)] group"
              >
                <BagIcon
                  name={b.icon}
                  size={16}
                  className="text-[var(--text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0"
                />
                <span className="truncate">{b.name}</span>
              </button>
            ))}
            {bags.length === 0 && (
              <div className="px-4 py-4 text-sm text-[var(--text-muted)] text-center italic">
                Aucun sac trouvé
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
