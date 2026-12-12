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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import confetti from "canvas-confetti";
import {
  CheckSquare,
  Eye,
  EyeOff,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  BagSelector,
  CircularProgress,
  SortableTaskItem,
} from "../components/checkpoint/ChecklistWidgets";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { bagsService, tasksService } from "../services/api";
import type { BagSummaryForChecklist, Task, TaskCategory } from "../types";

const TASK_CATEGORIES: Array<{ id: TaskCategory; color: string }> = [
  { id: "Général", color: "text-[var(--color-primary)]" },
  { id: "Courses", color: "text-blue-500" },
  { id: "Équipement", color: "text-emerald-500" },
];

export default function CheckPoint() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [bags, setBags] = useState<BagSummaryForChecklist[]>([]);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);
  const [activeBagName, setActiveBagName] = useState<string | null>(() =>
    localStorage.getItem("peakpacker_active_bag_name")
  );
  const debounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const updateTasksAndCache = useCallback(
    (newTasks: Task[]) => {
      setTasks(newTasks);
      if (user?.id) tasksService.setCached(user.id, newTasks);
    },
    [user?.id]
  );

  const loadData = useCallback(async (userId: string) => {
    const cached = tasksService.getCached(userId);
    if (cached) setTasks(cached);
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
    if (user?.id) void loadData(user.id);
  }, [user?.id, loadData]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fireConfettiIfAllowed = (colors: string[], particleCount: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void confetti({ particleCount, spread: 75, origin: { y: 0.65 }, colors, zIndex: 9999 });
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
    updateTasksAndCache(tasks.map((t) => (t.id === id ? { ...t, text: newText } : t)));
    const existingTimer = debounceTimersRef.current[id];
    if (existingTimer) clearTimeout(existingTimer);
    debounceTimersRef.current[id] = setTimeout(() => {
      void tasksService.update(id, { text: newText }).catch(console.error);
      delete debounceTimersRef.current[id];
    }, 450);
  };

  const addTaskToCategory = async (categoryId: TaskCategory) => {
    if (!user) return;
    setHideCompleted(false);
    const catTasks = tasks.filter((t) => t.category === categoryId);
    const nextOrder =
      catTasks.length > 0 ? Math.max(...catTasks.map((t) => t.order_index)) + 1 : 0;
    try {
      const created = await tasksService.create(user.id, categoryId, nextOrder, "");
      setLastCreatedId(created.id);
      updateTasksAndCache([...tasks, created]);
    } catch {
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
    } catch {
      toast({ message: "Erreur lors de l'import du sac.", type: "error" });
    }
  };

  const handleUncheckAll = async () => {
    if (!user || tasks.every((t) => !t.completed)) return;
    updateTasksAndCache(tasks.map((t) => ({ ...t, completed: false })));
    setHideCompleted(false);
    await tasksService.uncheckAll(user.id).catch(console.error);
    toast({ message: "Toutes les cases ont été décochées pour votre prochain départ !" });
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
    const reindexedTasks = movedArray.map((t) =>
      t.category === movedTask.category ? { ...t, order_index: orderCounter++ } : t
    );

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
    return { done, total: tasks.length, percent: Math.round((done / tasks.length) * 100) };
  }, [tasks]);

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col print:bg-white print:text-black print:p-0 print:m-0 print:min-h-0">
      <style>{`
        @media print {
          @page { margin: 0; }
          body { padding: 1.5cm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6 print:hidden">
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
        <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
          {globalProgress.done > 0 && (
            <>
              <button
                type="button"
                onClick={() => setHideCompleted(!hideCompleted)}
                className={`flex items-center justify-center gap-2 px-4 h-11 rounded-full text-xs sm:text-sm font-semibold border transition-all ${
                  hideCompleted
                    ? "bg-[var(--text-color)] text-[var(--bg-color)] border-transparent"
                    : "bg-[var(--surface-color)] border-[var(--border-color)] text-[var(--text-color)] hover:border-[var(--color-primary)]"
                }`}
              >
                {hideCompleted ? <Eye size={16} /> : <EyeOff size={16} />}
                <span>{hideCompleted ? "Tout afficher" : "Masquer cochés"}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleUncheckAll()}
                title="Décocher toutes les cases sans supprimer la liste"
                className="flex items-center justify-center gap-2 bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-color)] h-11 px-4 rounded-full font-semibold hover:border-[var(--color-primary)] transition-all text-xs sm:text-sm"
              >
                <RotateCcw size={15} />
                <span>Décocher</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white h-11 px-5 rounded-full font-bold hover:brightness-110 active:scale-95 transition-all shadow-sm text-sm shadow-[var(--color-primary)]/20"
          >
            <Printer size={17} />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={clearAll}
            aria-label="Vider toute la liste"
            title="Vider toute la liste"
            className="flex items-center justify-center gap-1.5 bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-red-500 hover:border-red-500/50 h-11 px-4 rounded-full font-semibold transition-all text-sm"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">Vider</span>
          </button>
        </div>
      </div>

      {/* PROGRESSION GLOBALE */}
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

      {/* LISTE DES CATÉGORIES */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div data-no-swipe className="flex flex-col gap-6">
          {TASK_CATEGORIES.map((category) => {
            const categoryTasks = tasks.filter((t) => t.category === category.id);
            const visibleTasks = hideCompleted
              ? categoryTasks.filter((t) => !t.completed)
              : categoryTasks;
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
                      onClick={() => void addTaskToCategory(category.id)}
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
                    items={visibleTasks.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {visibleTasks.map((task) => (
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

                  {visibleTasks.length === 0 && (
                    <div className="px-5 py-6 text-center text-[var(--text-muted)] italic text-sm print:hidden">
                      {categoryTasks.length > 0 && hideCompleted
                        ? "Tous les éléments de cette catégorie sont cochés !"
                        : category.id === "Équipement"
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
