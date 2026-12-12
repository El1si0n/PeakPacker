import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Grid,
  Image as ImageIcon,
  Info,
  Link as LinkIcon,
  Loader2,
  PackagePlus,
  Pencil,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { BRANDS_DIRECTORY } from "../lib/brands";
import { GEAR_PRESETS, type GearPreset } from "../lib/gearCatalog";
import { storageService } from "../services/api";
import { CATEGORIES, CURRENCIES, type Category, type Item, type ItemDraft } from "../types";
import { Modal } from "./Modal";

interface ItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: ItemDraft) => Promise<void>;
  initialData?: Item | null;
}

export function ItemModal({ isOpen, onClose, onSave, initialData }: ItemModalProps) {
  const { user } = useAuth();
  const { toast } = useUI();
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<Category>("Autre");
  const [weightInput, setWeightInput] = useState("100");
  const [priceInput, setPriceInput] = useState("0");
  const [currency, setCurrency] = useState("€");
  const [quantityInput, setQuantityInput] = useState("1");
  const [url, setUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const preferredCurrency = localStorage.getItem("preferred_devise") || "€";
    if (initialData) {
      setName(initialData.name);
      setBrand(initialData.brand ?? "");
      setCategory(initialData.category);
      setWeightInput(String(initialData.weight ?? 0));
      setPriceInput(String(initialData.price ?? 0));
      setCurrency(initialData.currency || preferredCurrency);
      setQuantityInput(String(initialData.quantity ?? 1));
      setUrl(initialData.url ?? "");
      setImageUrl(initialData.image_url ?? "");
      setNotes(initialData.notes ?? "");
    } else {
      setName("");
      setBrand("");
      setCategory("Autre");
      setWeightInput("100");
      setPriceInput("0");
      setCurrency(preferredCurrency);
      setQuantityInput("1");
      setUrl("");
      setImageUrl("");
      setNotes("");
    }
    setPendingFile(null);
    setLocalPreviewUrl(null);
  }, [initialData, isOpen]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const matchingPresets = useMemo(() => {
    const query = name.trim().toLowerCase();
    if (!query || query.length < 2 || initialData) return [];
    return GEAR_PRESETS.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        `${p.brand} ${p.name}`.toLowerCase().includes(query)
    ).slice(0, 4);
  }, [name, initialData]);

  const applyPreset = (preset: GearPreset) => {
    setName(preset.name);
    setBrand(preset.brand);
    setCategory(preset.category);
    setWeightInput(String(preset.weight));
    if (preset.price !== undefined) {
      setPriceInput(String(preset.price));
    }
    toast({ message: `Caractéristiques de "${preset.brand} ${preset.name}" pré-remplies !` });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const clearSelectedImage = () => {
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setPendingFile(null);
    setLocalPreviewUrl(null);
    setImageUrl("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeight = weightInput.trim() === "" ? 0 : Number.parseFloat(weightInput);
    const parsedPrice = priceInput.trim() === "" ? 0 : Number.parseFloat(priceInput);
    const parsedQuantity = Number.parseInt(quantityInput, 10);

    if (!Number.isFinite(parsedWeight) || parsedWeight < 0) {
      toast({ message: "Veuillez saisir un poids valide (>= 0 g).", type: "error" });
      return;
    }

    setLoading(true);
    let uploadedUrl: string | null = null;
    try {
      let finalImageUrl = imageUrl.trim();
      if (pendingFile && user) {
        uploadedUrl = await storageService.uploadWebPImage(user.id, pendingFile);
        finalImageUrl = uploadedUrl;
      }

      await onSave({
        id: initialData?.id,
        name: name.trim(),
        brand: brand.trim() || undefined,
        category,
        weight: parsedWeight,
        price: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
        currency,
        quantity: Number.isFinite(parsedQuantity) && parsedQuantity >= 1 ? parsedQuantity : 1,
        url: url.trim() || undefined,
        image_url: finalImageUrl || undefined,
        notes: notes.trim() || undefined,
      });

      if (initialData?.image_url && initialData.image_url !== finalImageUrl) {
        await storageService.removeIfOwned(initialData.image_url);
      }

      onClose();
    } catch (err) {
      if (uploadedUrl) {
        await storageService.removeIfOwned(uploadedUrl);
      }
      console.error(err);
      toast({
        message: translateSupabaseError(err, "Erreur lors de la sauvegarde de l'équipement."),
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const quantityNum = Math.max(1, Number.parseInt(quantityInput, 10) || 1);
  const previewSrc = localPreviewUrl || imageUrl.trim();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="item-modal-title"
      maxWidthClass="max-w-3xl px-0 sm:px-6"
      panelClassName="h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-3xl"
    >
      {/* Header */}
      <div className="p-5 sm:p-6 pb-4 flex justify-between items-center border-b border-[var(--border-color)] shrink-0 bg-[var(--surface-color)]">
        <h2
          id="item-modal-title"
          className="text-xl sm:text-2xl font-bold text-[var(--text-color)] tracking-tight flex items-center gap-3"
        >
          {initialData ? (
            <Pencil size={24} className="text-[var(--color-primary)]" />
          ) : (
            <PackagePlus size={24} className="text-[var(--color-primary)]" />
          )}
          {initialData ? "Modifier l'équipement" : "Nouvel équipement"}
        </h2>
        <button
          type="button"
          aria-label="Fermer la fenêtre"
          onClick={onClose}
          className="p-2 text-[var(--text-muted)] hover:bg-[var(--bg-color)] rounded-full transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="p-5 sm:p-6 overflow-y-auto flex-grow">
        <form id="item-form" onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* 1. SECTION PRINCIPALE */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Info size={17} className="text-[var(--color-primary)]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Informations principales
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-name" className="text-sm font-semibold text-[var(--text-color)]">
                  Nom du produit <span className="text-red-500">*</span>
                </label>
                <input
                  id="item-name"
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)]"
                  placeholder="ex: Hubba Hubba NX, NeoAir XLite..."
                />
                {matchingPresets.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[11px] font-bold text-[var(--color-primary)] flex items-center gap-1 mr-1">
                      <Sparkles size={12} /> Auto-remplir :
                    </span>
                    {matchingPresets.map((preset) => (
                      <button
                        key={`${preset.brand}-${preset.name}`}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="text-xs px-2.5 py-1 rounded-full bg-[var(--bg-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors font-medium text-[var(--text-color)] tabular-nums"
                      >
                        {preset.brand} {preset.name}{" "}
                        <span className="text-[var(--text-muted)]">({preset.weight} g)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-brand" className="text-sm font-semibold text-[var(--text-color)]">
                  Marque
                </label>
                <input
                  id="item-brand"
                  type="text"
                  list="brands-list"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)]"
                  placeholder="MSR, Osprey, Decathlon..."
                />
                <datalist id="brands-list">
                  {BRANDS_DIRECTORY.map((b) => (
                    <option key={b.name} value={b.name} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          {/* 2. SECTION MÉTRIQUES & CATÉGORIE */}
          <div className="flex flex-col gap-4 pt-5 border-t border-[var(--border-color)]">
            <div className="flex items-center gap-2">
              <Grid size={17} className="text-[var(--color-primary)]" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Détails techniques
              </h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-category" className="text-sm font-semibold text-[var(--text-color)]">
                  Catégorie <span className="text-red-500">*</span>
                </label>
                <select
                  id="item-category"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-3.5 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-weight" className="text-sm font-semibold text-[var(--text-color)]">
                  Poids (g) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="item-weight"
                    required
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl pl-4 pr-9 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)] tabular-nums"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] font-bold text-sm pointer-events-none">
                    g
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-price" className="text-sm font-semibold text-[var(--text-color)]">
                  Prix
                </label>
                <div className="relative flex items-center">
                  <input
                    id="item-price"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl pl-4 pr-14 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)] tabular-nums"
                  />
                  <select
                    aria-label="Devise du prix"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="absolute right-2.5 h-10 bg-transparent pl-1 outline-none font-bold text-sm text-[var(--text-muted)] cursor-pointer hover:text-[var(--text-color)]"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="item-quantity" className="text-sm font-semibold text-[var(--text-color)]">
                  Quantité
                </label>
                <div className="flex items-center h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl overflow-hidden focus-within:border-[var(--color-primary)] transition-all">
                  <button
                    type="button"
                    aria-label="Diminuer la quantité"
                    onClick={() => setQuantityInput(String(Math.max(1, quantityNum - 1)))}
                    className="px-3.5 h-full text-[var(--text-muted)] hover:bg-[var(--surface-color)] hover:text-[var(--text-color)] transition-colors font-bold"
                  >
                    -
                  </button>
                  <input
                    id="item-quantity"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    value={quantityInput}
                    onChange={(e) => setQuantityInput(e.target.value)}
                    onBlur={() => {
                      if (!Number.parseInt(quantityInput, 10) || Number.parseInt(quantityInput, 10) < 1) {
                        setQuantityInput("1");
                      }
                    }}
                    className="w-full text-center bg-transparent py-2 outline-none font-bold text-base sm:text-sm text-[var(--text-color)] min-w-0 tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label="Augmenter la quantité"
                    onClick={() => setQuantityInput(String(quantityNum + 1))}
                    className="px-3.5 h-full text-[var(--text-muted)] hover:bg-[var(--surface-color)] hover:text-[var(--color-primary)] transition-colors font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3. SECTION MÉDIAS & NOTES */}
          <div className="flex flex-col gap-4 pt-5 border-t border-[var(--border-color)]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="item-url"
                  className="text-sm font-semibold text-[var(--text-color)] flex items-center gap-2"
                >
                  <LinkIcon size={15} /> URL Boutique
                </label>
                <input
                  id="item-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full h-12 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 outline-none focus:border-[var(--color-primary)] transition-all text-base sm:text-sm text-[var(--text-color)]"
                  placeholder="https://decathlon.fr/..."
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-[var(--text-color)] flex items-center gap-2">
                  <ImageIcon size={15} /> Photo (Fichier WebP ou URL)
                </span>
                <div className="flex gap-2">
                  <label className="flex-1 flex items-center justify-center gap-2 h-12 px-3 bg-[var(--bg-color)] border border-dashed border-[var(--border-color)] hover:border-[var(--color-primary)] rounded-2xl cursor-pointer transition-all relative overflow-hidden">
                    {previewSrc ? (
                      <>
                        <img
                          src={previewSrc}
                          alt="Aperçu"
                          className="absolute inset-0 w-full h-full object-cover opacity-25"
                        />
                        <span className="relative z-10 text-xs font-bold text-[var(--color-primary)] flex items-center gap-1.5 truncate">
                          <Check size={14} /> {pendingFile ? pendingFile.name : "Image définie"}
                        </span>
                      </>
                    ) : (
                      <>
                        <UploadCloud size={17} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-xs font-medium text-[var(--text-muted)] truncate">
                          Importer une photo
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {previewSrc && (
                    <button
                      type="button"
                      aria-label="Retirer l'image"
                      onClick={clearSelectedImage}
                      className="h-12 w-12 shrink-0 flex items-center justify-center rounded-2xl bg-[var(--bg-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-red-500 hover:border-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                {!pendingFile && (
                  <input
                    id="item-image-url"
                    aria-label="URL de l'image"
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full h-10 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl px-3.5 outline-none focus:border-[var(--color-primary)] transition-all text-base sm:text-xs text-[var(--text-color)] mt-1"
                    placeholder="Ou coller une URL d'image (https://...)"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="item-notes" className="text-sm font-semibold text-[var(--text-color)]">
                Notes &amp; État
              </label>
              <textarea
                id="item-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl px-4 py-3 outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/15 transition-all font-medium text-base sm:text-sm text-[var(--text-color)] resize-none"
                placeholder="Taille M, petite usure sur le côté droit, acheté en 2024..."
              />
            </div>
          </div>
        </form>
      </div>

      {/* Footer with Save */}
      <div className="p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-[var(--surface-color)] border-t border-[var(--border-color)] shrink-0">
        <button
          type="submit"
          form="item-form"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white font-bold text-base py-3.5 rounded-2xl hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 shadow-lg shadow-[var(--color-primary)]/20"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={22} />
          ) : (
            <>
              <Save size={20} />
              {initialData ? "Enregistrer" : "Ajouter"}
            </>
          )}
        </button>
      </div>
    </Modal>
  );
}
