import { useState } from "react";
import { Archive, Droplet, Shirt, Sparkles, Weight } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { getCategoryIcon } from "../../lib/icons";
import { formatWeight } from "../../lib/packMetrics";
import type { CategoryWeightSlice, PackMetrics } from "../../types";

const CHART_COLORS = [
  "#FF5A00",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#06B6D4",
  "#64748B",
];

interface PackAnalyticsProps {
  metrics: PackMetrics;
  chartData: ReadonlyArray<CategoryWeightSlice>;
  isGroupView: boolean;
}

export function PackAnalytics({ metrics, chartData, isGroupView }: PackAnalyticsProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const activeSlice = selectedIndex >= 0 ? chartData[selectedIndex] : undefined;
  const isUltralight = !isGroupView && metrics.base > 0 && metrics.base <= 4500;

  return (
    <div className="lg:w-1/3 flex flex-col gap-6">
      {/* 4 Métriques clés */}
      <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-5 sm:p-6 rounded-3xl shadow-sm flex flex-col gap-4 tabular-nums">
        <div className="flex items-center justify-between pb-3.5 border-b border-[var(--border-color)]">
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[var(--text-muted)] text-xs font-bold uppercase tracking-wider">
                Poids de base
              </span>
              {isUltralight && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                  <Sparkles size={10} /> Ultralight
                </span>
              )}
            </div>
            <span className="text-2xl sm:text-3xl font-bold text-[var(--text-color)]">
              {formatWeight(metrics.base)}
            </span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 flex items-center justify-center shrink-0">
            <Archive className="text-emerald-500" size={21} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pb-3.5 border-b border-[var(--border-color)]">
          <div className="flex flex-col bg-[var(--bg-color)]/60 border border-[var(--border-color)] rounded-2xl p-3">
            <span className="text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Droplet className="text-blue-500" size={13} /> Consommables
            </span>
            <span className="text-lg sm:text-xl font-bold text-[var(--text-color)]">
              {formatWeight(metrics.consumable)}
            </span>
          </div>

          <div className="flex flex-col bg-[var(--bg-color)]/60 border border-[var(--border-color)] rounded-2xl p-3">
            <span className="text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Shirt className="text-emerald-500" size={13} /> Porté sur soi
            </span>
            <span className="text-lg sm:text-xl font-bold text-[var(--text-color)]">
              {formatWeight(metrics.worn)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex flex-col">
            <span className="text-[var(--color-primary)] text-xs font-bold uppercase tracking-wider mb-1">
              {isGroupView ? "Total groupe (sur le dos)" : "Total sur le dos"}
            </span>
            <span className="text-3xl sm:text-4xl font-black text-[var(--color-primary)]">
              {formatWeight(metrics.totalOnBack)}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary)]/15 flex items-center justify-center">
            <Weight className="text-[var(--color-primary)]" size={23} />
          </div>
        </div>
      </div>

      {/* Répartition par catégorie (Donut + Barres tactiles visibles mobile & desktop) */}
      <div className="bg-[var(--bg-color)] border border-[var(--border-color)] p-5 sm:p-6 rounded-3xl shadow-sm flex flex-col">
        <h3 className="font-bold text-base sm:text-lg text-[var(--text-color)] mb-2">
          Répartition sur le dos
        </h3>

        {chartData.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">
            Ajoutez des équipements non portés sur soi pour visualiser la répartition.
          </p>
        ) : (
          <>
            <div className="w-full h-[185px] mt-2 relative">
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 tabular-nums px-6 text-center">
                {activeSlice ? (
                  <>
                    <span className="text-xl font-black text-[var(--text-color)]">
                      {formatWeight(activeSlice.value)}
                    </span>
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider truncate max-w-[110px]">
                      {activeSlice.name}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-black text-[var(--text-color)]">
                      {formatWeight(metrics.totalOnBack)}
                    </span>
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                      Sur le dos
                    </span>
                  </>
                )}
              </div>

              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[...chartData]}
                    isAnimationActive={false}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={78}
                    stroke="var(--bg-color)"
                    strokeWidth={2}
                    paddingAngle={2}
                    dataKey="value"
                    onMouseLeave={() => setSelectedIndex(-1)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                        opacity={selectedIndex === -1 || selectedIndex === index ? 1 : 0.35}
                        style={{ outline: "none", cursor: "pointer" }}
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() =>
                          setSelectedIndex((prev) => (prev === index ? -1 : index))
                        }
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Légende interactive visible sur mobile ET desktop */}
            <div className="mt-4 flex flex-col gap-2 tabular-nums">
              {chartData.map((entry, index) => {
                const pct =
                  metrics.totalOnBack > 0
                    ? Math.round((entry.value / metrics.totalOnBack) * 100)
                    : 0;
                const color = CHART_COLORS[index % CHART_COLORS.length];
                const isSelected = selectedIndex === index;

                return (
                  <button
                    key={entry.name}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onMouseLeave={() => setSelectedIndex(-1)}
                    onClick={() => setSelectedIndex((prev) => (prev === index ? -1 : index))}
                    className={`w-full text-left p-2 rounded-xl transition-all border ${
                      isSelected
                        ? "bg-[var(--surface-color)] border-[var(--border-color)]"
                        : "border-transparent hover:bg-[var(--surface-color)]/60"
                    } ${selectedIndex !== -1 && !isSelected ? "opacity-50" : "opacity-100"}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[var(--text-color)] flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        {getCategoryIcon(entry.name)}
                        {entry.name}
                      </span>
                      <span className="font-bold text-[var(--text-color)]">
                        {formatWeight(entry.value)}{" "}
                        <span className="text-[var(--text-muted)] font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[var(--surface-color)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
