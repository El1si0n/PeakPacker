import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Layers,
  List,
  Map as MapIcon,
  Maximize,
  Minimize,
  Plus,
  Star,
  Tent,
} from "lucide-react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents, ZoomControl } from "react-leaflet";
import { BivouacDetailPanel } from "../components/bivouac/BivouacDetailPanel";
import { BivouacFormDrawer } from "../components/bivouac/BivouacFormDrawer";
import { BivouacListView } from "../components/bivouac/BivouacListView";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { bivouacService } from "../services/api";
import type { BivouacLog } from "../types";

const createBivouacIcon = (isHovered = false) =>
  new L.DivIcon({
    html: `<div style="background-color: color-mix(in srgb, var(--surface-color) 92%, transparent); backdrop-filter: blur(8px); color: var(--color-primary); width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border-radius: 50%; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15); border: 2px solid ${
      isHovered ? "var(--color-primary)" : "var(--border-color)"
    }; transition: transform 0.2s ease; transform: ${
      isHovered ? "scale(1.08)" : "scale(1)"
    };"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/></svg></div>`,
    className: "bg-transparent border-none",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -22],
  });

function MapInteraction({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapViewUpdater({ position }: { position: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (!position) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
      map.setView(position, Math.max(map.getZoom(), 9), { animate: true });
    }, 120);
    return () => clearTimeout(timer);
  }, [position, map]);
  return null;
}

function MapSizeInvalidator({ triggerKey }: { triggerKey: string }) {
  const map = useMap();
  useEffect(() => {
    const timers = [
      setTimeout(() => map.invalidateSize(), 50),
      setTimeout(() => map.invalidateSize(), 220),
    ];
    return () => timers.forEach(clearTimeout);
  }, [triggerKey, map]);

  useEffect(() => {
    const handleResize = () => map.invalidateSize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [map]);

  return null;
}

export default function Bivouac() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const [logs, setLogs] = useState<BivouacLog[]>(() =>
    user?.id ? (bivouacService.getCached(user.id) ?? []) : []
  );
  const [activeLogId, setActiveLogId] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [pickingOnMobileMap, setPickingOnMobileMap] = useState(false);
  const [draftLocation, setDraftLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [searchQuery, setSearchQuery] = useState("");
  const [mapStyle, setMapStyle] = useState<"voyager" | "satellite" | "topo">("voyager");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(
    () => document.documentElement.getAttribute("data-theme") === "dark"
  );

  useEffect(() => {
    const syncTheme = () =>
      setIsDarkTheme(document.documentElement.getAttribute("data-theme") === "dark");
    window.addEventListener("theme_updated", syncTheme);
    return () => window.removeEventListener("theme_updated", syncTheme);
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    bivouacService
      .fetchAll(user.id)
      .then((fresh) => {
        if (active) setLogs(fresh);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [user?.id]);

  const activeLog = useMemo(
    () => (activeLogId ? (logs.find((l) => l.id === activeLogId) ?? null) : null),
    [logs, activeLogId]
  );

  const editingLog = useMemo(
    () => (editingLogId ? (logs.find((l) => l.id === editingLogId) ?? null) : null),
    [logs, editingLogId]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        (l.description?.toLowerCase().includes(q) ?? false) ||
        (l.companions?.toLowerCase().includes(q) ?? false)
    );
  }, [logs, searchQuery]);

  const openCreateDrawer = () => {
    setViewMode("map");
    setActiveLogId(null);
    setEditingLogId(null);
    setDraftLocation(null);
    setPickingOnMobileMap(false);
    setShowDrawer(true);
  };

  const handleMarkerClick = (id: string) => {
    setActiveLogId(id);
    setShowDrawer(false);
    setEditingLogId(null);
    setPickingOnMobileMap(false);
    setDraftLocation(null);
  };

  const startEditLog = (log: BivouacLog) => {
    setEditingLogId(log.id);
    setDraftLocation({ lat: log.lat, lng: log.lng });
    setActiveLogId(null);
    setViewMode("map");
    setShowDrawer(true);
  };

  const handleDeleteLog = (log: BivouacLog) => {
    confirm({
      title: "Supprimer ce spot de bivouac ?",
      message: `Êtes-vous sûr de vouloir supprimer "${log.title}" ? Cette action est irréversible.`,
      confirmText: "Supprimer",
      variant: "danger",
      onConfirm: async () => {
        const nextLogs = logs.filter((l) => l.id !== log.id);
        setLogs(nextLogs);
        if (user) bivouacService.setCached(user.id, nextLogs);
        setActiveLogId(null);
        await bivouacService.remove(log.id, log.image_url);
        toast({ message: "Spot supprimé avec succès." });
      },
    });
  };

  const handleSaveSpot = async (
    spot: Omit<BivouacLog, "id" | "user_id">,
    editingId?: string | null,
    previousImageUrl?: string | null
  ) => {
    if (!user) return;
    const saved = await bivouacService.save(user.id, spot, editingId, previousImageUrl);
    const nextLogs = editingId
      ? logs.map((l) => (l.id === editingId ? saved : l))
      : [saved, ...logs];
    setLogs(nextLogs);
    bivouacService.setCached(user.id, nextLogs);
    setShowDrawer(false);
    setEditingLogId(null);
    setDraftLocation(null);
    setActiveLogId(saved.id);
    toast({ message: editingId ? "Spot mis à jour !" : "Nouveau bivouac enregistré !" });
  };

  const isSidePanelVisible = (Boolean(activeLog) || showDrawer) && !pickingOnMobileMap;
  const averageRating =
    logs.length > 0 ? (logs.reduce((acc, l) => acc + l.rating, 0) / logs.length).toFixed(1) : "—";

  const voyagerTileUrl = isDarkTheme
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

  return (
    <div className="pt-8 pb-36 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto flex flex-col min-h-screen">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-6 flex-shrink-0">
        <div className="flex flex-col items-start">
          <div className="flex items-center gap-3 mb-2">
            <MapIcon className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
              Bivouac
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-base sm:text-lg">
            Tracez, documentez et revivez vos meilleures nuits dehors.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-[var(--surface-color)] border border-[var(--border-color)] p-1 rounded-full h-12">
            <button
              type="button"
              onClick={() => setViewMode("map")}
              className={`px-4 h-10 rounded-full flex items-center gap-2 text-sm font-semibold transition-all ${
                viewMode === "map"
                  ? "bg-[var(--bg-color)] text-[var(--color-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
              }`}
            >
              <MapIcon size={16} />
              Carte
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-4 h-10 rounded-full flex items-center gap-2 text-sm font-semibold transition-all tabular-nums ${
                viewMode === "list"
                  ? "bg-[var(--bg-color)] text-[var(--color-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
              }`}
            >
              <List size={16} />
              Liste ({logs.length})
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateDrawer}
            className="flex flex-grow sm:flex-grow-0 items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 h-12 rounded-full font-bold text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-[var(--color-primary)]/20 whitespace-nowrap"
          >
            <Plus size={19} />
            <span>Ajouter un spot</span>
          </button>
        </div>
      </div>

      {viewMode === "list" ? (
        <BivouacListView
          logs={logs}
          filteredLogs={filteredLogs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectSpot={(id) => {
            setViewMode("map");
            handleMarkerClick(id);
          }}
          onAddSpot={openCreateDrawer}
        />
      ) : (
        <div className="flex flex-col lg:flex-row gap-6 flex-grow min-h-0 relative">
          {pickingOnMobileMap && (
            <div className="lg:hidden bg-[var(--color-primary)] text-white px-4 py-3 rounded-2xl font-bold text-sm flex items-center justify-between shadow-md">
              <span>Touchez la carte pour placer votre bivouac</span>
              <button
                type="button"
                onClick={() => setPickingOnMobileMap(false)}
                className="underline text-xs ml-3"
              >
                Retour au formulaire
              </button>
            </div>
          )}

          <AnimatePresence>
            {isSidePanelVisible && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className={
                  isFullscreen
                    ? "fixed bottom-0 left-0 right-0 lg:left-4 lg:bottom-4 lg:top-4 lg:w-[400px] z-[1000] flex flex-col"
                    : "w-full lg:w-[400px] flex-shrink-0 flex flex-col z-40"
                }
              >
                {activeLog && (
                  <BivouacDetailPanel
                    log={activeLog}
                    isFullscreen={isFullscreen}
                    onEdit={startEditLog}
                    onDelete={handleDeleteLog}
                    onClose={() => setActiveLogId(null)}
                  />
                )}

                {showDrawer && !activeLog && (
                  <BivouacFormDrawer
                    editingLog={editingLog}
                    draftLocation={draftLocation}
                    onLocationChange={setDraftLocation}
                    onRequestMapPickOnMobile={() => setPickingOnMobileMap(true)}
                    onClose={() => {
                      setShowDrawer(false);
                      setEditingLogId(null);
                      setDraftLocation(null);
                    }}
                    onSubmitSpot={handleSaveSpot}
                    isFullscreen={isFullscreen}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div
            className={
              isFullscreen
                ? "fixed inset-0 z-[900] overflow-hidden"
                : `z-0 flex-grow min-h-[54dvh] md:min-h-[460px] lg:min-h-[600px] border border-[var(--border-color)] rounded-3xl shadow-sm relative ${
                    !isSidePanelVisible ? "w-full block" : "hidden lg:block lg:w-2/3"
                  } overflow-hidden`
            }
          >
            <div className="absolute top-4 left-4 z-[400] flex gap-2.5 flex-wrap tabular-nums">
              <div className="bg-[var(--surface-color)]/90 backdrop-blur border border-[var(--border-color)] px-3.5 h-10 rounded-full flex items-center gap-2 shadow-sm text-[var(--text-color)]">
                <Tent size={16} className="text-[var(--color-primary)]" />
                <span className="font-bold text-xs sm:text-sm">
                  {logs.length} {logs.length <= 1 ? "Nuit" : "Nuits"}
                </span>
              </div>
              <div className="bg-[var(--surface-color)]/90 backdrop-blur border border-[var(--border-color)] px-3.5 h-10 rounded-full flex items-center gap-2 shadow-sm text-[var(--text-color)]">
                <Star size={16} className="text-amber-500" />
                <span className="font-bold text-xs sm:text-sm">{averageRating} Moy.</span>
              </div>
            </div>

            <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                aria-label={isFullscreen ? "Quitter le plein écran" : "Carte plein écran"}
                title={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
                className="bg-[var(--surface-color)]/90 backdrop-blur border border-[var(--border-color)] w-11 h-11 flex items-center justify-center rounded-full shadow-sm text-[var(--text-color)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
              >
                {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
              </button>
              <button
                type="button"
                onClick={() =>
                  setMapStyle(
                    mapStyle === "voyager" ? "topo" : mapStyle === "topo" ? "satellite" : "voyager"
                  )
                }
                aria-label="Changer de fond de carte"
                title={`Fond de carte : ${mapStyle}`}
                className="bg-[var(--surface-color)]/90 backdrop-blur border border-[var(--border-color)] w-11 h-11 flex items-center justify-center rounded-full shadow-sm text-[var(--text-color)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] transition-all"
              >
                <Layers size={19} />
              </button>
            </div>

            <MapContainer
              center={[45.5, 3.1]}
              zoom={6}
              zoomControl={false}
              attributionControl={false}
              className="absolute inset-0 bg-[#141416] z-0"
            >
              <ZoomControl position="bottomright" />

              {mapStyle === "voyager" ? (
                <TileLayer key={voyagerTileUrl} attribution="" url={voyagerTileUrl} />
              ) : mapStyle === "satellite" ? (
                <TileLayer
                  attribution=""
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                />
              ) : (
                <TileLayer
                  attribution=""
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                />
              )}

              <MapInteraction
                onMapClick={(lat, lng) => {
                  setDraftLocation({ lat, lng });
                  setPickingOnMobileMap(false);
                  setShowDrawer(true);
                  setActiveLogId(null);
                }}
              />

              {logs.map((log) => (
                <Marker
                  key={log.id}
                  position={[log.lat, log.lng]}
                  icon={createBivouacIcon(activeLogId === log.id)}
                  eventHandlers={{ click: () => handleMarkerClick(log.id) }}
                />
              ))}

              {draftLocation && (showDrawer || pickingOnMobileMap) && (
                <Marker
                  position={[draftLocation.lat, draftLocation.lng]}
                  icon={createBivouacIcon(true)}
                />
              )}

              <MapSizeInvalidator triggerKey={`${isSidePanelVisible}-${isFullscreen}-${viewMode}`} />
              <MapViewUpdater
                position={
                  draftLocation && showDrawer
                    ? [draftLocation.lat, draftLocation.lng]
                    : activeLog
                      ? [activeLog.lat, activeLog.lng]
                      : null
                }
              />
            </MapContainer>

            <div className="absolute bottom-1.5 left-3 z-[400] text-[10px] text-[var(--text-muted)] opacity-70 pointer-events-none select-none bg-[var(--bg-color)]/70 backdrop-blur-sm px-2 py-0.5 rounded-full">
              {mapStyle === "voyager"
                ? "© OpenStreetMap contributors · © CARTO"
                : "© Esri · OpenStreetMap"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
