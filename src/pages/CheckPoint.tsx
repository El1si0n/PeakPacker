import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import confetti from "canvas-confetti";
import {
  Check,
  CheckSquare,
  ChevronDown,
  GripVertical,
  PackagePlus,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { BagIcon } from "../lib/bagIcons";
import { bagsService, tasksService } from "../services/api";
import type { BagSummaryForChecklist, Task, TaskCategory } from "../types";

const TASK_CATEGORIES: Array<{ id: TaskCategory; color: string }> = [
  { id: "Général", color: "text-[var(--color-primary)]" },
  { id: "Courses", color: "text-blue-500" },
  { id: "Équipement", color: "text-emerald-500" },
];

function SortableTaskItem({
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
    if (autoFocus) {
      textareaRef.current?.focus();
    }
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
        {/* Drag Handle avec touch-none pour éviter le vol du geste tactile par le scroll mobile */}
        <button
          type="button"
          aria-label="Réordonner la tâche"
          {...attributes}
          {...listeners}
          className="touch-none cursor-grab active:cursor-grabbing p-1.5 mt-0.5 sm:mt-0 text-[var(--text-muted)] hover:text-[var(--text-color)] opacity-50 hover:opacity-100 transition-opacity flex-shrink-0 print:hidden"
        >
          <GripVertical size={18} />
        </button>

        {/* Checkbox */}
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

        {/* Inline Input */}
        <textarea
          ref={textareaRef}
          aria-label="Texte de la tâche"
          value={task.text}
          onChange={(e) => updateText(task.id, e.target.value)}
          rows={1}
          placeholder="Nouvelle tâche..."
          className={`field-sizing-content w-full font-medium text-base sm:text-[15px] bg-transparent border-none outline-none focus:ring-0 px-1 py-1 resize-none overflow-hidden transition-colors print:text-black print:p-0 ${
            task.completed ? "text-[var(--text-muted)] line-through print:text-gray-500" : "text-[var(--text-color)]"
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

function CircularProgress({ percent, colorClass }: { percent: number; colorClass: string }) {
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

function BagSelector({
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

export default function CheckPoint() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [bags, setBags] = useState<BagSummaryForChecklist[]>([]);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);
  const [activeBagName, setActiveBagName] = useState<string | null>(() =>
    localStorage.getItem("peakpacker_active_bag_name")
  );
  const debounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const updateTasksAndCache = useCallback(
    (newTasks: Task[]) => {
      setTasks(newTasks);
      if (user?.id) {
        tasksService.setCached(user.id, newTasks);
      }
    },
    [user?.id]
  );

  const loadData = useCallback(async (userId: string) => {
    const cached = tasksService.getCached(userId);
    if (cached) {
      setTasks(cached);
    }

    try {
      const [freshTasks, freshBags] = await Promise.all([
        tasksService.fetchAll(userId),
        bagsService.fetchChecklistSummaries(userId),
      ]);
      setTasks(freshTasks);
      setBags(freshBags);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void loadData(user.id);
    }
  }, [user?.id, loadData]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fireConfettiIfAllowed = (colors: string[], particleCount: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void confetti({
      particleCount,
      spread: 75,
      origin: { y: 0.65 },
      colors,
      zIndex: 9999,
    });
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newCompleted = !task.completed;

    const newTasks = tasks.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t));
    updateTasksAndCache(newTasks);

    if (newCompleted) {
      const catTasks = newTasks.filter((t) => t.category === task.category && t.text.trim() !== "");
      const isCatComplete = catTasks.length > 0 && catTasks.every((t) => t.completed);
      const allTasks = newTasks.filter((t) => t.text.trim() !== "");
      const isAllComplete = allTasks.length > 0 && allTasks.every((t) => t.completed);

      if (isAllComplete) {
        fireConfettiIfAllowed(["#FF5A00", "#22c55e", "#3b82f6"], 130);
      } else if (isCatComplete) {
        const catColorMap: Record<TaskCategory, string> = {
          Général: "#FF5A00",
          Courses: "#3b82f6",
          Équipement: "#10b981",
        };
        fireConfettiIfAllowed([catColorMap[task.category]], 55);
      }
    }

    await tasksService.update(id, { completed: newCompleted }).catch(console.error);
  };

  const removeTask = async (id: string) => {
    updateTasksAndCache(tasks.filter((t) => t.id !== id));
    await tasksService.remove(id).catch(console.error);
  };

  const updateTaskText = (id: string, newText: string) => {
    const nextTasks = tasks.map((t) => (t.id === id ? { ...t, text: newText } : t));
    updateTasksAndCache(nextTasks);

    const existingTimer = debounceTimersRef.current[id];
    if (existingTimer) {
      clearTimeout(existingTimer);
    }
    debounceTimersRef.current[id] = setTimeout(() => {
      void tasksService.update(id, { text: newText }).catch(console.error);
      delete debounceTimersRef.current[id];
    }, 450);
  };

  const addTaskToCategory = async (categoryId: TaskCategory) => {
    if (!user) return;
    const catTasks = tasks.filter((t) => t.category === categoryId);
    const nextOrder =
      catTasks.length > 0 ? Math.max(...catTasks.map((t) => t.order_index)) + 1 : 0;

    try {
      const created = await tasksService.create(user.id, categoryId, nextOrder, "");
      setLastCreatedId(created.id);
      updateTasksAndCache([...tasks, created]);
    } catch (err) {
      console.error(err);
      toast({ message: "Impossible d'ajouter la tâche.", type: "error" });
    }
  };

  const handleImportBag = async (selectedBag: BagSummaryForChecklist) => {
    if (!user) return;

    setActiveBagName(selectedBag.name);
    localStorage.setItem("peakpacker_active_bag_name", selectedBag.name);

    const eqTasksToDelete = tasks.filter((t) => t.category === "Équipement").map((t) => t.id);
    const remainingTasks = tasks.filter((t) => t.category !== "Équipement");

    const bagItemNames = selectedBag.bag_items
      .filter((bi) => {
        if (!bi.item?.name) return false;
        const assignedTo = bi.assigned_to || selectedBag.user_id;
        return assignedTo === user.id;
      })
      .map((bi) => {
        const qty = bi.quantity || 1;
        return qty > 1 ? `${bi.item?.name} x${qty}` : (bi.item?.name ?? "");
      })
      .filter(Boolean);

    try {
      const inserted = await tasksService.replaceEquipmentTasks(
        user.id,
        eqTasksToDelete,
        bagItemNames
      );
      updateTasksAndCache([...remainingTasks, ...inserted]);
      toast({ message: `Équipement du sac "${selectedBag.name}" importé !` });
    } catch (err) {
      console.error(err);
      toast({ message: "Erreur lors de l'import du sac.", type: "error" });
    }
  };

  const clearAll = () => {
    confirm({
      title: "Vider toute la check-list ?",
      message: "Êtes-vous sûr de vouloir supprimer toutes les tâches de la liste ?",
      confirmText: "Vider",
      variant: "danger",
      onConfirm: async () => {
        updateTasksAndCache([]);
        setActiveBagName(null);
        localStorage.removeItem("peakpacker_active_bag_name");
        if (user) await tasksService.clearAll(user.id);
        toast({ message: "Check-list vidée avec succès." });
      },
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!user || !over || active.id === over.id) return;

    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);
    const movedTask = tasks[oldIndex];
    if (oldIndex === -1 || newIndex === -1 || !movedTask) return;

    const movedArray = arrayMove(tasks, oldIndex, newIndex);
    let orderCounter = 0;
    const reindexedTasks = movedArray.map((t) => {
      if (t.category === movedTask.category) {
        return { ...t, order_index: orderCounter++ };
      }
      return t;
    });

    updateTasksAndCache(reindexedTasks);

    const categoryTasksToSync = reindexedTasks.filter((t) => t.category === movedTask.category);
    await tasksService.upsertOrder(user.id, categoryTasksToSync).catch(console.error);
  };

  const handlePrint = () => {
    const originalTitle = document.title;
    const dateStr = new Date().toLocaleDateString("fr-FR");
    document.title = activeBagName
      ? `PeakPacker - ${activeBagName}`
      : `PeakPacker - Check-list ${dateStr}`;
    window.print();
    document.title = originalTitle;
  };

  const globalProgress = useMemo(() => {
    if (tasks.length === 0) return { done: 0, total: 0, percent: 0 };
    const done = tasks.filter((t) => t.completed).length;
    return {
      done,
      total: tasks.length,
      percent: Math.round((done / tasks.length) * 100),
    };
  }, [tasks]);

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col print:bg-white print:text-black print:p-0 print:m-0 print:min-h-0">
      <style>{`
        @media print {
          @page { margin: 0; }
          body {
            padding: 1.5cm;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      {/* HEADER IMPRESSION */}
      <div className="hidden print:flex items-center gap-4 mb-4 border-b-2 border-slate-200 pb-4">
        <img src="/favicon.svg" alt="PeakPacker Logo" className="w-12 h-12" />
        <div className="flex-grow">
          <h1 className="text-3xl font-black uppercase tracking-tight text-[var(--color-primary)]">
            PeakPacker
          </h1>
          <p className="text-gray-500 font-medium text-sm">Check-list de terrain</p>
        </div>
        <div className="text-right flex flex-col gap-1 items-end">
          <div className="text-sm font-bold text-black border-2 border-black rounded-lg px-3 py-1 bg-slate-50 uppercase tracking-widest">
            {activeBagName || "MODÈLE GÉNÉRAL"}
          </div>
          <span className="text-xs text-gray-500 italic mt-1">
            Date : {new Date().toLocaleDateString("fr-FR")}
          </span>
        </div>
      </div>

      {/* HEADER ÉCRAN */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6 print:hidden">
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-3 mb-2">
            <CheckSquare className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
              Check-list
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-base sm:text-lg">
            La liste de vérification ultime pour partir l&apos;esprit léger.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white h-12 md:px-5 rounded-full font-bold hover:brightness-110 active:scale-95 transition-all shadow-sm text-sm shadow-[var(--color-primary)]/20"
          >
            <Printer size={18} />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] h-12 md:px-6 rounded-full font-semibold hover:bg-[var(--text-color)] hover:text-[var(--bg-color)] active:scale-95 transition-all shadow-sm text-sm"
          >
            <RefreshCw size={17} />
            <span>Nouvelle</span>
          </button>
        </div>
      </div>

      {/* BARRE DE PROGRESSION GLOBALE */}
      {globalProgress.total > 0 && (
        <div className="mb-6 bg-[var(--surface-color)] border border-[var(--border-color)] rounded-2xl p-4 flex items-center gap-4 print:hidden tabular-nums">
          <div className="flex-grow">
            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider mb-2">
              <span className="text-[var(--text-muted)]">
                Préparation {activeBagName ? `• ${activeBagName}` : ""}
              </span>
              <span className="text-[var(--color-primary)]">
                {globalProgress.done} / {globalProgress.total} ({globalProgress.percent}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-[var(--bg-color)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-300"
                style={{ width: `${globalProgress.percent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* LISTE DES TÂCHES */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div data-no-swipe className="flex flex-col gap-6">
          {TASK_CATEGORIES.map((category) => {
            const categoryTasks = tasks.filter((t) => t.category === category.id);
            const completedCount = categoryTasks.filter((t) => t.completed).length;
            const percent =
              categoryTasks.length > 0
                ? Math.round((completedCount / categoryTasks.length) * 100)
                : 0;
            const allCompleted =
              categoryTasks.length > 0 && completedCount === categoryTasks.length;

            return (
              <div
                key={category.id}
                className="bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl shadow-sm flex flex-col print:bg-white print:border-none print:shadow-none print:rounded-none print:mb-8"
              >
                <div
                  className={`px-4 sm:px-5 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-2 transition-colors print:px-0 print:border-black print:border-b-2 print:pb-2 print:mb-2 ${
                    allCompleted ? "bg-[var(--bg-color)]/50 print:bg-transparent" : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
                    <div className="print:hidden">
                      <CircularProgress percent={percent} colorClass={category.color} />
                    </div>
                    <h2 className="font-bold text-lg sm:text-xl text-[var(--text-color)] print:text-black print:text-2xl print:uppercase">
                      {category.id}
                    </h2>
                    {categoryTasks.length > 0 && (
                      <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums print:hidden">
                        {completedCount}/{categoryTasks.length}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 justify-end print:hidden min-w-0">
                    {category.id === "Équipement" && (
                      <BagSelector
                        bags={bags}
                        selectedBagName={activeBagName}
                        onSelect={handleImportBag}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => addTaskToCategory(category.id)}
                      aria-label={`Ajouter une tâche dans ${category.id}`}
                      title={`Ajouter une tâche dans ${category.id}`}
                      className="w-9 h-9 rounded-full bg-[var(--bg-color)] border border-[var(--border-color)] flex items-center justify-center flex-shrink-0 text-[var(--text-color)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all shadow-sm"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col divide-y divide-[var(--border-color)] overflow-hidden rounded-b-3xl print:divide-transparent print:gap-1">
                  <SortableContext
                    items={categoryTasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {categoryTasks.map((task) => (
                      <SortableTaskItem
                        key={task.id}
                        task={task}
                        autoFocus={task.id === lastCreatedId}
                        toggleTask={toggleTask}
                        removeTask={removeTask}
                        updateText={updateTaskText}
                      />
                    ))}
                  </SortableContext>

                  {categoryTasks.length === 0 && (
                    <div className="px-5 py-6 text-center text-[var(--text-muted)] italic text-sm print:hidden">
                      {category.id === "Équipement"
                        ? "Importez une configuration de sac ou cliquez sur « + » pour ajouter un équipement."
                        : "Aucune tâche. Cliquez sur « + » pour en ajouter."}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}
