import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Droplet, ExternalLink, Loader2, Mountain, Shirt, Weight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { translateSupabaseError } from "../lib/authErrors";
import { BRANDS_DIRECTORY } from "../lib/brands";
import { getCategoryIcon } from "../lib/icons";
import {
  calculateCategoryBreakdown,
  calculatePackMetrics,
  formatWeight,
  sanitizeExternalUrl,
} from "../lib/packMetrics";
import { shareService } from "../services/api";
import type { PackItem, SharedPackRecord } from "../types";

const COLORS = ["#FF5A00", "#3B82F6", "#10B981", "#F59E0B", "#EC4899", "#06B6D4", "#64748B"];

export default function SharePack() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [packData, setPackData] = useState<SharedPackRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSharedPack = async () => {
      if (!id) {
        setError("Lien de partage invalide.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const record = await shareService.fetchSharedPack(id);
        if (!record) {
          setError("Ce sac partagé n'existe pas ou a été supprimé.");
        } else {
          setPackData(record);
        }
      } catch (err: unknown) {
        setError(translateSupabaseError(err, "Impossible de charger ce sac partagé."));
      } finally {
        setLoading(false);
      }
    };

    void fetchSharedPack();
  }, [id]);

  const metrics = useMemo(() => calculatePackMetrics(packData?.data ?? []), [packData]);
  const chartData = useMemo(() => calculateCategoryBreakdown(packData?.data ?? [], false), [packData]);

  const groupedItems = useMemo(() => {
    if (!packData?.data) return [];
    const groups: Record<string, PackItem[]> = {};
    for (const pi of packData.data) {
      if (!pi.item) continue;
      const cat = pi.item.category || "Autre";
      const bucket = groups[cat] ?? [];
      bucket.push(pi);
      groups[cat] = bucket;
    }
    return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  }, [packData]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-color)]">
        <Loader2 className="w-12 h-12 text-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  if (error || !packData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-color)] p-4 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4 opacity-60" />
        <h1 className="text-2xl font-bold text-[var(--text-color)] mb-2">Sac introuvable</h1>
        <p className="text-[var(--text-muted)] mb-6 max-w-md">{error}</p>
        <Link
          to="/"
          className="px-6 py-3 bg-[var(--color-primary)] text-white rounded-full font-bold hover:brightness-110 transition-all"
        >
          Créer mon propre sac sur PeakPacker
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-color)] pb-24">
      {/* Header Banner */}
      <div className="bg-[var(--surface-color)] border-b border-[var(--border-color)]">
        <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 flex flex-col items-center text-center">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-[var(--color-primary)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
              <Mountain className="text-white w-6 h-6" />
            </div>
            <span className="font-bold text-lg tracking-tight text-[var(--text-color)]">
              PeakPacker
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-[var(--text-color)] mb-2 tracking-tight">
            {packData.name}
          </h1>
          <p className="text-[var(--text-muted)] mb-8 text-sm">
            Configuration partagée depuis PeakPacker
          </p>

          <div className="flex items-end justify-center gap-2 mb-2 tabular-nums">
            <span className="text-5xl sm:text-7xl font-black text-[var(--color-primary)] tracking-tighter leading-none">
              {formatWeight(metrics.base)}
            </span>
          </div>
          <span className="font-bold text-[var(--text-muted)] uppercase tracking-widest text-xs mt-1">
            Poids de base
          </span>

          {/* Side metrics */}
          <div className="grid grid-cols-3 gap-4 sm:gap-8 mt-8 pt-8 border-t border-[var(--border-color)] w-full max-w-lg tabular-nums">
            <div className="flex flex-col">
              <span className="text-[var(--text-color)] font-bold text-lg sm:text-xl">
                {formatWeight(metrics.consumable)}
              </span>
              <span className="text-[var(--text-muted)] text-[11px] uppercase font-semibold">
                Consommables
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[var(--text-color)] font-bold text-lg sm:text-xl">
                {formatWeight(metrics.worn)}
              </span>
              <span className="text-[var(--text-muted)] text-[11px] uppercase font-semibold">
                Porté sur soi
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[var(--color-primary)] font-black text-lg sm:text-xl">
                {formatWeight(metrics.totalOnBack)}
              </span>
              <span className="text-[var(--text-muted)] text-[11px] uppercase font-semibold">
                Total sur le dos
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10 flex flex-col md:flex-row gap-10 items-start">
        {/* Chart Column */}
        <div className="w-full md:w-1/3 flex flex-col md:sticky md:top-8">
          <h2 className="font-bold mb-4 text-lg text-[var(--text-color)] border-b border-[var(--border-color)] pb-2">
            Répartition sur le dos
          </h2>
          {chartData.length > 0 ? (
            <>
              <div className="h-60 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      stroke="none"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none tabular-nums">
                  <div className="text-center">
                    <span className="block text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-wider mb-0.5">
                      Sur le dos
                    </span>
                    <span className="block text-[var(--text-color)] font-black text-lg">
                      {formatWeight(metrics.totalOnBack)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 mt-4 tabular-nums">
                {chartData.map((data, index) => (
                  <div key={data.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="font-medium text-[var(--text-color)] flex items-center gap-1.5">
                        {getCategoryIcon(data.name)} {data.name}
                      </span>
                    </div>
                    <span className="font-bold text-[var(--text-muted)]">
                      {formatWeight(data.value)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">Aucun poids porté dans le sac.</p>
          )}
        </div>

        {/* List Column */}
        <div className="w-full md:w-2/3 flex flex-col gap-8">
          {groupedItems.map(([category, catItems]) => {
            const catWeight = catItems.reduce(
              (sum, pi) => sum + (pi.isWorn ? 0 : (pi.item?.weight ?? 0) * pi.quantity),
              0
            );
            return (
              <div key={category} className="flex flex-col">
                <div className="flex items-center justify-between mb-3 border-b border-[var(--border-color)] pb-2 tabular-nums">
                  <h3 className="font-bold text-lg text-[var(--text-color)] flex items-center gap-2">
                    {getCategoryIcon(category)} {category}
                  </h3>
                  <span className="font-bold text-[var(--color-primary)]">
                    {formatWeight(catWeight)}
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {catItems.map((pi) => {
                    const safeUrl = sanitizeExternalUrl(pi.item?.url);
                    const totalItemWeight = (pi.item?.weight ?? 0) * (pi.quantity || 1);
                    const brandData = pi.item?.brand
                      ? BRANDS_DIRECTORY.find(
                          (b) => b.name.toLowerCase() === pi.item.brand?.toLowerCase()
                        )
                      : undefined;

                    return (
                      <div
                        key={pi.id}
                        className={`flex items-center justify-between bg-[var(--surface-color)] border border-[var(--border-color)] p-3 rounded-2xl gap-3 ${
                          pi.isWorn ? "opacity-80" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          {pi.item?.brand ? (
                            <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-white rounded-lg border border-[var(--border-color)] overflow-hidden">
                              {brandData ? (
                                <img
                                  src={`https://www.google.com/s2/favicons?domain=${brandData.domain}&sz=64`}
                                  alt={pi.item.brand}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  className="w-full h-full object-contain p-1.5"
                                />
                              ) : (
                                <span className="text-[9px] font-black uppercase text-[var(--color-primary)]">
                                  {pi.item.brand.substring(0, 3)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-[var(--bg-color)] rounded-lg border border-[var(--border-color)]">
                              {getCategoryIcon(pi.item?.category || "Autre")}
                            </div>
                          )}

                          <div className="flex flex-col min-w-0">
                            {pi.item?.brand && (
                              <span className="text-[10px] font-black uppercase tracking-widest text-[var(--color-primary)] opacity-85">
                                {pi.item.brand}
                              </span>
                            )}
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[var(--text-color)] truncate">
                                {pi.item?.name}
                              </span>
                              {pi.quantity > 1 && (
                                <span className="text-xs font-bold bg-[var(--border-color)] px-1.5 py-0.5 rounded text-[var(--text-muted)] tabular-nums">
                                  x{pi.quantity}
                                </span>
                              )}
                              {pi.isWorn && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500">
                                  <Shirt size={11} /> Porté
                                </span>
                              )}
                              {pi.isConsumable && !pi.isWorn && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500">
                                  <Droplet size={11} /> Conso
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                          <span
                            className={`font-bold flex items-center gap-1 text-sm ${
                              pi.isWorn
                                ? "text-[var(--text-muted)] line-through"
                                : "text-[var(--text-color)]"
                            }`}
                          >
                            <Weight size={14} className="text-[var(--text-muted)]" />
                            {formatWeight(totalItemWeight)}
                          </span>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Lien produit ${pi.item?.name}`}
                              className="p-2 bg-[var(--bg-color)] rounded-lg text-[var(--text-muted)] hover:text-[var(--color-primary)] transition-colors"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer CTA */}
      <div className="max-w-4xl mx-4 lg:mx-auto mt-12 mb-8 p-6 sm:p-10 bg-[var(--surface-color)]/80 backdrop-blur-md rounded-3xl border border-[var(--border-color)] flex flex-col md:flex-row items-center gap-8 justify-between shadow-sm">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left flex-1">
          <div className="w-16 h-16 flex-shrink-0 bg-[var(--color-primary)] rounded-2xl flex items-center justify-center shadow-xl shadow-[var(--color-primary)]/20">
            <Mountain className="text-white w-8 h-8" />
          </div>
          <div className="flex flex-col justify-center">
            <h2 className="font-black text-2xl sm:text-3xl text-[var(--text-color)] mb-2 tracking-tight">
              Créez votre propre sac
            </h2>
            <p className="text-[var(--text-muted)] text-sm sm:text-base max-w-lg leading-relaxed">
              PeakPacker aide les randonneurs à référencer leur matériel, alléger leurs sacs en solo ou en groupe, et documenter leurs spots de bivouac.
            </p>
          </div>
        </div>

        <Link
          to="/"
          className="w-full md:w-auto px-8 py-4 bg-[var(--color-primary)] text-white font-bold text-base rounded-2xl hover:brightness-110 active:scale-95 transition-all shadow-xl shadow-[var(--color-primary)]/20 whitespace-nowrap text-center flex-shrink-0"
        >
          Ouvrir PeakPacker
        </Link>
      </div>
    </div>
  );
}
