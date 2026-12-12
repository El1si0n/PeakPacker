import { useEffect, useState } from "react";
import {
  Check,
  Loader2,
  LocateFixed,
  MapPin,
  Save,
  Tent,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/useAuth";
import { useUI } from "../../contexts/useUI";
import { translateSupabaseError } from "../../lib/authErrors";
import { storageService } from "../../services/api";
import { WEATHER_LABELS, WEATHER_TYPES, type BivouacLog, type WeatherType } from "../../types";
import { WeatherIcon } from "./WeatherIcon";

interface BivouacFormDrawerProps {
  editingLog: BivouacLog | null;
  draftLocation: { lat: number; lng: number } | null;
  onLocationChange: (loc: { lat: number; lng: number } | null) => void;
  onRequestMapPickOnMobile: () => void;
  onClose: () => void;
  onSubmitSpot: (
    spot: Omit<BivouacLog, "id" | "user_id">,
    editingId?: string | null,
    previousImageUrl?: string | null
  ) => Promise<void>;
  isFullscreen: boolean;
}

export function BivouacFormDrawer({
  editingLog,
  draftLocation,
  onLocationChange,
  onRequestMapPickOnMobile,
  onClose,
  onSubmitSpot,
  isFullscreen,
}: BivouacFormDrawerProps) {
  const { user } = useAuth();
  const { toast } = useUI();

  const [title, setTitle] = useState("");
  const [gpsInput, setGpsInput] = useState("");
  const [companions, setCompanions] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0] ?? "");
  const [rating, setRating] = useState(5);
  const [weather, setWeather] = useState<WeatherType>("Sun");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (editingLog) {
      setTitle(editingLog.title || "");
      setCompanions(editingLog.companions ?? "");
      setDate(editingLog.date || (new Date().toISOString().split("T")[0] ?? ""));
      setRating(editingLog.rating || 5);
      setWeather(
        WEATHER_TYPES.includes(editingLog.weather as WeatherType)
          ? (editingLog.weather as WeatherType)
          : "Sun"
      );
      setImageUrl(editingLog.image_url ?? "");
      setDescription(editingLog.description || "");
      setGpsInput(`${editingLog.lat.toFixed(4)}, ${editingLog.lng.toFixed(4)}`);
    } else {
      setTitle("");
      setCompanions("");
      setDate(new Date().toISOString().split("T")[0] ?? "");
      setRating(5);
      setWeather("Sun");
      setImageUrl("");
      setDescription("");
    }
    setPendingFile(null);
    setLocalPreviewUrl(null);
  }, [editingLog]);

  useEffect(() => {
    if (draftLocation) {
      setGpsInput(`${draftLocation.lat.toFixed(4)}, ${draftLocation.lng.toFixed(4)}`);
    }
  }, [draftLocation]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const handleGpsTextChange = (raw: string) => {
    setGpsInput(raw);
    const parts = raw.includes(",") ? raw.split(",") : raw.trim().split(/\s+/);
    const rawLat = parts[0];
    const rawLng = parts[1];
    if (parts.length === 2 && rawLat !== undefined && rawLng !== undefined) {
      const lat = Number.parseFloat(rawLat.trim());
      const lng = Number.parseFloat(rawLng.trim());
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        onLocationChange({ lat, lng });
        return;
      }
    }
    if (!raw.trim()) {
      onLocationChange(null);
    }
  };

  const handleUseCurrentGps = () => {
    if (!("geolocation" in navigator)) {
      toast({ message: "La géolocalisation n'est pas disponible sur cet appareil.", type: "error" });
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        onLocationChange(loc);
        setGpsInput(`${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
        toast({ message: "Position GPS récupérée !" });
      },
      () => {
        setIsLocating(false);
        toast({
          message: "Impossible d'obtenir votre position GPS. Vérifiez les permissions du navigateur.",
          type: "error",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast({ message: "L'image ne doit pas dépasser 15 Mo avant compression.", type: "error" });
      return;
    }
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setPendingFile(file);
    setLocalPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setPendingFile(null);
    setLocalPreviewUrl(null);
    setImageUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      toast({ message: "Veuillez donner un nom au lieu de bivouac.", type: "error" });
      return;
    }
    if (!draftLocation) {
      toast({
        message: "Veuillez définir la position GPS (via la carte, votre GPS ou en coordonnées).",
        type: "error",
      });
      return;
    }

    setIsSaving(true);
    let uploadedUrl: string | null = null;
    try {
      let finalImageUrl = imageUrl.trim();
      if (pendingFile) {
        uploadedUrl = await storageService.uploadWebPImage(user.id, pendingFile);
        finalImageUrl = uploadedUrl;
      }

      await onSubmitSpot(
        {
          lat: draftLocation.lat,
          lng: draftLocation.lng,
          title: title.trim(),
          date,
          rating,
          description: description.trim(),
          companions: companions.trim() || undefined,
          image_url: finalImageUrl || undefined,
          weather,
        },
        editingLog?.id,
        editingLog?.image_url
      );
    } catch (err) {
      if (uploadedUrl) {
        await storageService.removeIfOwned(uploadedUrl);
      }
      console.error(err);
      toast({
        message: translateSupabaseError(err, "Erreur lors de l'enregistrement du spot."),
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewSrc = localPreviewUrl || imageUrl.trim();

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-[var(--surface-color)] border border-[var(--border-color)] p-5 sm:p-6 shadow-xl flex flex-col overflow-y-auto scrollbar-none ${
        isFullscreen
          ? "rounded-t-3xl lg:rounded-3xl max-h-[85vh] lg:max-h-[calc(100vh-2rem)]"
          : "rounded-3xl max-h-[82vh] lg:max-h-none"
      }`}
    >
      <div className="flex items-center justify-between mb-5 pb-4 border-b border-[var(--border-color)] shrink-0">
        <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-color)] tracking-tight flex items-center gap-3">
          <Tent size={25} className="text-[var(--color-primary)]" />
          {editingLog ? "Modifier le spot" : "Nouveau spot"}
        </h2>
        <button
          type="button"
          aria-label="Fermer le formulaire"
          onClick={onClose}
          className="p-2 text-[var(--text-muted)] hover:bg-[var(--bg-color)] rounded-full transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex flex-col gap-4 flex-grow">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bivouac-title"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
          >
            Nom du lieu <span className="text-red-500">*</span>
          </label>
          <input
            id="bivouac-title"
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Lac d'Aubert, Refuge d'Ayous..."
            className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 py-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none transition-all text-[var(--text-color)]"
          />
        </div>

        {/* Localisation GPS avec boutons d'aide mobile */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bivouac-gps"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
          >
            Localisation GPS <span className="text-red-500">*</span>
          </label>
          <input
            id="bivouac-gps"
            type="text"
            value={gpsInput}
            onChange={(e) => handleGpsTextChange(e.target.value)}
            placeholder="Ex: 42.8425, 0.1458"
            className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 py-3 focus:border-[var(--color-primary)] outline-none transition-all font-mono text-base sm:text-sm text-[var(--text-color)] tabular-nums"
          />
          <div className="flex flex-wrap gap-2 mt-1">
            <button
              type="button"
              onClick={handleUseCurrentGps}
              disabled={isLocating}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--bg-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] text-xs font-semibold text-[var(--text-color)] transition-colors"
            >
              {isLocating ? (
                <Loader2 size={14} className="animate-spin text-[var(--color-primary)]" />
              ) : (
                <LocateFixed size={14} className="text-[var(--color-primary)]" />
              )}
              <span>Ma position GPS</span>
            </button>
            <button
              type="button"
              onClick={onRequestMapPickOnMobile}
              className="lg:hidden flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--bg-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] text-xs font-semibold text-[var(--text-color)] transition-colors"
            >
              <MapPin size={14} className="text-[var(--color-primary)]" />
              <span>Pointer sur la carte</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bivouac-companions"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
          >
            Compagnons
          </label>
          <input
            id="bivouac-companions"
            type="text"
            value={companions}
            onChange={(e) => setCompanions(e.target.value)}
            placeholder="Ex: En solo, ou avec Camille et Léo"
            className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 py-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none transition-all text-[var(--text-color)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bivouac-date"
              className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
            >
              Date
            </label>
            <input
              id="bivouac-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-3 h-12 focus:border-[var(--color-primary)] outline-none transition-all text-[var(--text-color)] text-base sm:text-sm tabular-nums"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bivouac-rating"
              className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
            >
              Note / 5
            </label>
            <input
              id="bivouac-rating"
              type="number"
              min="1"
              max="5"
              value={rating}
              onChange={(e) => setRating(Math.min(5, Math.max(1, Number.parseInt(e.target.value, 10) || 5)))}
              className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-3 h-12 focus:border-[var(--color-primary)] outline-none transition-all text-[var(--text-color)] text-base sm:text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1">
            Météo
          </span>
          <div className="flex gap-2 flex-wrap">
            {WEATHER_TYPES.map((w) => (
              <button
                key={w}
                type="button"
                aria-label={WEATHER_LABELS[w]}
                title={WEATHER_LABELS[w]}
                onClick={() => setWeather(w)}
                className={`flex items-center justify-center w-11 h-11 rounded-full border transition-all ${
                  weather === w
                    ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-md shadow-[var(--color-primary)]/20"
                    : "bg-[var(--bg-color)] text-[var(--text-muted)] border-[var(--border-color)] hover:border-[var(--color-primary)]"
                }`}
              >
                <WeatherIcon weather={w} />
              </button>
            ))}
          </div>
        </div>

        {/* Photo WebP différée à l'enregistrement */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1">
            Photo du bivouac
          </span>
          <div className="flex gap-2">
            <label className="flex-1 flex items-center justify-center gap-2 h-12 px-3 bg-[var(--bg-color)] border border-dashed border-[var(--border-color)] hover:border-[var(--color-primary)] rounded-2xl cursor-pointer transition-all relative overflow-hidden">
              {previewSrc ? (
                <>
                  <img
                    src={previewSrc}
                    alt="Aperçu bivouac"
                    className="absolute inset-0 w-full h-full object-cover opacity-30"
                  />
                  <span className="relative z-10 text-xs font-bold text-[var(--color-primary)] flex items-center gap-1.5 truncate">
                    <Check size={15} /> {pendingFile ? pendingFile.name : "Photo prête"}
                  </span>
                </>
              ) : (
                <>
                  <UploadCloud size={18} className="text-[var(--text-muted)] shrink-0" />
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    Prendre photo / Importer
                  </span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
            </label>
            {previewSrc && (
              <button
                type="button"
                aria-label="Retirer la photo"
                onClick={clearImage}
                className="w-12 h-12 shrink-0 flex items-center justify-center rounded-2xl bg-[var(--bg-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-red-500 transition-colors"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
          {!pendingFile && (
            <input
              type="url"
              aria-label="URL de la photo"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full h-10 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl px-3 outline-none focus:border-[var(--color-primary)] transition-all text-base sm:text-xs text-[var(--text-color)] mt-1"
              placeholder="Ou coller une URL d'image (https://...)"
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="bivouac-notes"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] pl-1"
          >
            Journal de bord
          </label>
          <textarea
            id="bivouac-notes"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Point d'eau, exposition au vent, souvenirs..."
            className="bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl p-4 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none transition-all w-full resize-none text-[var(--text-color)]"
          />
        </div>
      </div>

      <div className="shrink-0 mt-5 pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="w-full flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 py-3.5 rounded-2xl font-bold hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 shadow-lg shadow-[var(--color-primary)]/20"
        >
          {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
          Enregistrer le spot
        </button>
      </div>
    </form>
  );
}
