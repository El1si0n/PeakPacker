import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Backpack,
  ChevronLeft,
  Copy,
  Droplet,
  Globe,
  Loader2,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Share2,
  Shirt,
  Trash2,
  Users,
} from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AddFromInventoryModal } from "../components/sac/AddFromInventoryModal";
import { PackAnalytics } from "../components/sac/PackAnalytics";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { BagIcon } from "../lib/bagIcons";
import { getCategoryIcon } from "../lib/icons";
import {
  calculateCategoryBreakdown,
  calculatePackMetrics,
  formatWeight,
  sanitizeExternalUrl,
} from "../lib/packMetrics";
import { supabase } from "../lib/supabase";
import { bagsService, shareService } from "../services/api";
import { BAG_ICON_NAMES, CATEGORIES, type BagCollaborator, type Item, type PackConfig } from "../types";

function IconPicker({
  currentIcon,
  onChange,
}: {
  currentIcon?: string | null;
  onChange: (iconName: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Changer l'icône du sac"
        title="Changer l'icône du sac"
        className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 hover:border-[var(--color-primary)] transition-all flex-shrink-0 group shadow-sm"
      >
        <BagIcon
          name={currentIcon}
          size={24}
          className="group-hover:scale-110 transition-transform duration-200"
        />
      </button>

      {isOpen && <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />}

      {isOpen && (
        <div className="absolute top-full mt-2 left-0 w-max bg-[var(--surface-color)]/95 backdrop-blur-xl border border-[var(--border-color)] rounded-3xl shadow-xl z-50 p-3 pp-popover-in grid grid-cols-4 gap-2">
          {BAG_ICON_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              aria-label={`Icône ${name}`}
              onClick={() => {
                onChange(name);
                setIsOpen(false);
              }}
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${
                currentIcon === name || (!currentIcon && name === "Backpack")
                  ? "bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/20"
                  : "text-[var(--text-color)] hover:bg-[var(--bg-color)] hover:text-[var(--color-primary)] bg-[var(--bg-color)]/50 border border-transparent hover:border-[var(--border-color)]"
              }`}
            >
              <BagIcon name={name} size={20} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Sac() {
  const { user } = useAuth();
  const { confirm, toast } = useUI();
  const { id: selectedConfigId } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [configs, setConfigs] = useState<PackConfig[]>([]);
  const [inventoryItems, setInventoryItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTabUserId, setSelectedTabUserId] = useState<string>("global");

  const loadData = useCallback(async (userId: string) => {
    const cached = bagsService.getCached(userId);
    if (cached) {
      setInventoryItems(cached.inventory);
      setConfigs(cached.configs);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const { configs: freshConfigs, inventory: freshInventory } =
        await bagsService.fetchAllWithInventory(userId);
      setInventoryItems(freshInventory);
      setConfigs(freshConfigs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      void loadData(user.id);
    }
  }, [user?.id, loadData]);

  // Gestion du lien d'invitation /sac?join=<token>
  const joinToken = searchParams.get("join");
  useEffect(() => {
    if (!joinToken || !user) return;

    const handleJoin = async () => {
      try {
        const targetBagId = await bagsService.joinBagByToken(
          joinToken,
          user.id,
          user.email || "Anonyme"
        );
        toast({
          message: "Vous avez rejoint la configuration d'expédition !",
          type: "success",
        });
        setSearchParams({}, { replace: true });
        await loadData(user.id);
        navigate(`/sac/${targetBagId}`, { replace: true });
      } catch (err) {
        setSearchParams({}, { replace: true });
        toast({
          message: translateSupabaseError(err, "Erreur lors de l'accès au sac partagé."),
          type: "error",
        });
      }
    };

    void handleJoin();
  }, [joinToken, user, loadData, navigate, setSearchParams, toast]);

  const activeConfig = useMemo(
    () => (selectedConfigId ? configs.find((c) => c.id === selectedConfigId) ?? null : null),
    [configs, selectedConfigId]
  );

  // Abonnement Realtime sur le sac actif
  useEffect(() => {
    if (!activeConfig?.id || !user?.id) return;
    const bagId = activeConfig.id;
    const userId = user.id;

    const channel = supabase
      .channel(`bag_${bagId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bag_items", filter: `bag_id=eq.${bagId}` },
        () => {
          void loadData(userId);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bags", filter: `id=eq.${bagId}` },
        () => {
          void loadData(userId);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [activeConfig?.id, user?.id, loadData]);

  const updateActiveConfig = (updater: (config: PackConfig) => PackConfig) => {
    if (!selectedConfigId) return;
    setConfigs((prev) => prev.map((c) => (c.id === selectedConfigId ? updater(c) : c)));
  };

  const collaborators = useMemo(() => {
    if (!activeConfig) return [];
    const map = new Map<string, BagCollaborator>();
    if (activeConfig.user_id) {
      map.set(activeConfig.user_id, {
        user_id: activeConfig.user_id,
        role: "owner",
        email: user?.id === activeConfig.user_id ? (user.email ?? undefined) : undefined,
      });
    }
    activeConfig.collaborators?.forEach((c) => {
      map.set(c.user_id, c);
    });
    return Array.from(map.values());
  }, [activeConfig, user]);

  const packItems = useMemo(() => {
    if (!activeConfig) return [];
    const validItems = activeConfig.items.filter((i) => Boolean(i.item));
    if (selectedTabUserId === "global") return validItems;
    return validItems.filter((i) => {
      const ownerId = i.assigned_to || activeConfig.user_id;
      return ownerId === selectedTabUserId;
    });
  }, [activeConfig, selectedTabUserId]);

  const metrics = useMemo(() => calculatePackMetrics(packItems), [packItems]);
  const chartData = useMemo(() => calculateCategoryBreakdown(packItems, false), [packItems]);

  const getUserDisplayName = (userId?: string, fallbackEmail?: string | null) => {
    if (!userId) return "Utilisateur";
    if (userId === user?.id) return "Moi";
    if (fallbackEmail) return fallbackEmail.split("@")[0] || "Utilisateur";
    const col = collaborators.find((c) => c.user_id === userId);
    if (col?.email) return col.email.split("@")[0] || "Utilisateur";
    return "Utilisateur";
  };

  const handleCreateBag = async () => {
    if (!user) return;
    try {
      const bagId = await bagsService.createBag(user.id, user.email || "");
      await loadData(user.id);
      navigate(`/sac/${bagId}`);
    } catch (err) {
      toast({ message: translateSupabaseError(err, "Impossible de créer le sac."), type: "error" });
    }
  };

  // VUE LISTE DES SACS (/sac)
  if (!selectedConfigId || (!activeConfig && !loading)) {
    return (
      <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col">
        <div className="mb-8 flex flex-col items-start gap-1">
          <div className="flex items-center gap-3 mb-2">
            <Backpack className="text-[var(--color-primary)] w-10 h-10 flex-shrink-0" />
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)]">
              Configurations
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-base sm:text-lg">
            Assemblez et optimisez vos sacs, en solo ou en équipe.
          </p>
        </div>

        {loading && configs.length === 0 ? (
          <div className="flex items-center justify-center py-20 flex-grow">
            <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <button
              type="button"
              onClick={handleCreateBag}
              className="bg-transparent border-2 border-dashed border-[var(--color-primary)]/50 rounded-3xl p-5 sm:p-8 flex sm:flex-col items-center sm:justify-center cursor-pointer hover:bg-[var(--color-primary)]/5 transition-all text-[var(--color-primary)] min-h-[88px] sm:h-[230px] group gap-4 sm:gap-0"
            >
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center sm:mb-4 group-hover:scale-110 transition-transform shrink-0">
                <Plus size={28} />
              </div>
              <span className="font-bold text-lg sm:text-xl">Créer une expédition</span>
            </button>

            {configs.map((config) => {
              const cfgMetrics = calculatePackMetrics(config.items);
              const uniqueUsers = new Set(config.collaborators?.map((c) => c.user_id) ?? []);
              if (config.user_id) uniqueUsers.add(config.user_id);
              const collabCount = uniqueUsers.size;

              return (
                <button
                  key={config.id}
                  type="button"
                  onClick={() => {
                    setSelectedTabUserId("global");
                    navigate(`/sac/${config.id}`);
                  }}
                  className="text-left bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl p-5 sm:p-6 flex flex-col cursor-pointer hover:border-[var(--color-primary)] hover:shadow-xl hover:shadow-[var(--color-primary)]/10 transition-all min-h-[155px] sm:h-[230px] group relative overflow-hidden tabular-nums"
                >
                  <div className="absolute top-0 right-0 p-4 sm:p-6 opacity-10 transform translate-x-2 -translate-y-2 sm:translate-x-4 sm:-translate-y-4 group-hover:scale-110 group-hover:opacity-20 transition-all pointer-events-none">
                    <BagIcon
                      name={config.icon || "Backpack"}
                      className="w-16 h-16 sm:w-24 sm:h-24"
                    />
                  </div>

                  <h2 className="font-bold text-xl sm:text-2xl mb-1 z-10 text-[var(--text-color)] truncate pr-8 pt-1 w-full">
                    {config.name}
                  </h2>

                  <div className="flex items-center gap-3 z-10 mb-auto mt-1">
                    <p className="text-[var(--text-muted)] text-sm font-medium">
                      {config.items.length} équipement{config.items.length > 1 ? "s" : ""} • Base{" "}
                      {formatWeight(cfgMetrics.base)}
                    </p>
                    {collabCount > 1 && (
                      <div className="flex items-center gap-1 text-xs font-bold text-white bg-[var(--color-primary)] px-2 py-0.5 rounded-full shadow-sm">
                        <Users size={12} /> {collabCount}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-end justify-between z-10 w-full border-t border-[var(--border-color)] pt-3.5">
                    <span className="text-[var(--text-muted)] font-bold text-xs uppercase tracking-wider">
                      Sur le dos
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-[var(--color-primary)]">
                      {formatWeight(cfgMetrics.totalOnBack)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (!activeConfig) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  // VUE DÉTAILLÉE D'UN SAC (/sac/:id)
  const handleNameBlur = async (rawName: string) => {
    const cleanName = rawName.trim() || "Nouvelle Expédition";
    updateActiveConfig((c) => ({ ...c, name: cleanName }));
    await bagsService.updateBag(activeConfig.id, { name: cleanName }).catch(console.error);
  };

  const handleIconUpdate = async (newIcon: string) => {
    updateActiveConfig((c) => ({ ...c, icon: newIcon }));
    await bagsService.updateBag(activeConfig.id, { icon: newIcon }).catch(console.error);
  };

  // Modificateurs ouverts à TOUTES les catégories avec exclusion mutuelle propre
  const toggleModifier = (bagItemId: string, field: "isConsumable" | "isWorn") => {
    const target = activeConfig.items.find((pi) => pi.id === bagItemId);
    if (!target) return;

    const nextValue = !target[field];
    const nextConsumable = field === "isConsumable" ? nextValue : nextValue ? false : target.isConsumable;
    const nextWorn = field === "isWorn" ? nextValue : nextValue ? false : target.isWorn;

    updateActiveConfig((c) => ({
      ...c,
      items: c.items.map((pi) =>
        pi.id === bagItemId
          ? { ...pi, isConsumable: nextConsumable, isWorn: nextWorn }
          : pi
      ),
    }));

    void bagsService
      .updateBagItem(bagItemId, {
        is_consumable: nextConsumable,
        is_worn: nextWorn,
      })
      .catch(console.error);
  };

  const updateQuantity = (bagItemId: string, delta: number) => {
    const target = activeConfig.items.find((p) => p.id === bagItemId);
    if (!target) return;
    const newQ = Math.max(1, target.quantity + delta);

    updateActiveConfig((c) => ({
      ...c,
      items: c.items.map((p) => (p.id === bagItemId ? { ...p, quantity: newQ } : p)),
    }));

    void bagsService.updateBagItem(bagItemId, { quantity: newQ }).catch(console.error);
  };

  const updateAssignedTo = (bagItemId: string, newUserId: string) => {
    updateActiveConfig((c) => ({
      ...c,
      items: c.items.map((p) => (p.id === bagItemId ? { ...p, assigned_to: newUserId } : p)),
    }));
    void bagsService.updateBagItem(bagItemId, { assigned_to: newUserId }).catch(console.error);
  };

  const removeItem = async (bagItemId: string) => {
    updateActiveConfig((c) => ({
      ...c,
      items: c.items.filter((p) => p.id !== bagItemId),
    }));
    await bagsService.removeBagItem(bagItemId).catch(console.error);
  };

  const handleTrashBag = () => {
    confirm({
      title: "Supprimer la configuration ?",
      message: `Êtes-vous sûr de vouloir supprimer "${activeConfig.name}" ? Vos équipements resteront dans votre inventaire.`,
      confirmText: "Supprimer",
      variant: "danger",
      onConfirm: async () => {
        await bagsService.deleteBag(activeConfig.id);
        setConfigs((prev) => prev.filter((c) => c.id !== activeConfig.id));
        navigate("/sac");
        toast({ message: "Configuration supprimée avec succès." });
      },
    });
  };

  const handleLeaveBag = () => {
    if (!user) return;
    confirm({
      title: "Quitter la configuration ?",
      message: "Êtes-vous sûr de vouloir quitter cette configuration de sac partagée ?",
      confirmText: "Quitter",
      variant: "danger",
      onConfirm: async () => {
        await bagsService.leaveBag(activeConfig.id, user.id);
        setConfigs((prev) => prev.filter((c) => c.id !== activeConfig.id));
        navigate("/sac");
        toast({ message: "Vous avez quitté la configuration." });
      },
    });
  };

  const handleInviteCollaborators = async () => {
    const token = activeConfig.invite_token || activeConfig.id;
    const shareUrl = `${window.location.origin}/sac?join=${token}`;
    await navigator.clipboard.writeText(shareUrl);
    toast({
      message: "Lien d'invitation collaboratif copié dans le presse-papiers !",
      type: "success",
      duration: 4500,
    });
  };

  const handlePublishReadOnly = async () => {
    if (!user) return;
    try {
      const itemsToPublish =
        selectedTabUserId === "global"
          ? packItems
          : activeConfig.items.filter((pi) => (pi.assigned_to || activeConfig.user_id) === selectedTabUserId);

      const shareId = await shareService.publishPack(user.id, activeConfig.name, itemsToPublish);
      const shareUrl = `${window.location.origin}/share/${shareId}`;
      await navigator.clipboard.writeText(shareUrl);
      toast({
        message: "Lien public en lecture seule généré et copié !",
        type: "success",
      });
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Erreur lors de la création du lien public."),
        type: "error",
      });
    }
  };

  const handleDuplicateBag = async () => {
    if (!user) return;
    try {
      const newBagId = await bagsService.duplicateBag(user.id, user.email || "", activeConfig);
      await loadData(user.id);
      setSelectedTabUserId("global");
      navigate(`/sac/${newBagId}`);
      toast({
        message: `Configuration "${activeConfig.name}" dupliquée avec succès !`,
        type: "success",
      });
    } catch (e) {
      toast({
        message: translateSupabaseError(e, "Erreur lors de la duplication du sac."),
        type: "error",
      });
    }
  };

  const addItemToPack = async (item: Item) => {
    if (!user) return;
    const existing = activeConfig.items.find((pi) => pi.item?.id === item.id);
    if (existing) {
      updateQuantity(existing.id, 1);
      return;
    }

    const targetUserId = selectedTabUserId === "global" ? user.id : selectedTabUserId;
    try {
      const createdPackItem = await bagsService.addItemToBag(
        activeConfig.id,
        item.id,
        targetUserId
      );
      updateActiveConfig((c) => ({
        ...c,
        items: [...c.items, createdPackItem],
      }));
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Impossible d'ajouter cet équipement."),
        type: "error",
      });
    }
  };

  const validInventoryOwnerIds = [
    ...(activeConfig.user_id ? [activeConfig.user_id] : []),
    ...collaborators.map((c) => c.user_id),
  ];

  return (
    <div className="pt-8 pb-32 md:pt-28 md:pb-16 px-4 max-w-7xl mx-auto min-h-screen flex flex-col">
      {/* HEADER VUE DÉTAILLÉE */}
      <div className="flex flex-col gap-4 mb-6 border-b border-[var(--border-color)] pb-6">
        <div className="flex items-center justify-between w-full gap-2">
          <button
            type="button"
            onClick={() => navigate("/sac")}
            className="flex items-center gap-1.5 text-[var(--color-primary)] hover:opacity-80 transition-opacity font-bold text-sm sm:text-base"
          >
            <ChevronLeft size={20} />
            Configurations
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDuplicateBag}
              aria-label="Dupliquer cette configuration"
              title="Dupliquer cette configuration"
              className="text-[var(--text-muted)] bg-[var(--surface-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors px-3.5 py-2 rounded-full font-bold flex items-center gap-2 text-xs sm:text-sm shadow-sm"
            >
              <Copy size={15} />
              <span className="hidden sm:inline">Dupliquer</span>
            </button>
            <button
              type="button"
              onClick={handlePublishReadOnly}
              aria-label="Publier en lecture seule"
              title="Publier un lien public en lecture seule"
              className="text-[var(--text-muted)] bg-[var(--surface-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors px-3.5 py-2 rounded-full font-bold flex items-center gap-2 text-xs sm:text-sm shadow-sm"
            >
              <Globe size={15} />
              <span className="hidden sm:inline">Publier</span>
            </button>
            <button
              type="button"
              onClick={handleInviteCollaborators}
              aria-label="Inviter des collaborateurs"
              title="Inviter des coéquipiers sur ce sac"
              className="text-white bg-[var(--color-primary)] hover:brightness-110 transition-all px-3.5 py-2 rounded-full font-bold flex items-center gap-2 text-xs sm:text-sm shadow-md"
            >
              <Share2 size={15} />
              <span className="hidden sm:inline">Inviter</span>
            </button>
            {activeConfig.user_id === user?.id ? (
              <button
                type="button"
                onClick={handleTrashBag}
                aria-label="Supprimer la configuration"
                title="Supprimer la configuration"
                className="text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors p-2.5 rounded-full ml-1"
              >
                <Trash2 size={19} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLeaveBag}
                aria-label="Quitter la configuration"
                title="Quitter la configuration"
                className="text-[var(--text-muted)] hover:text-orange-500 hover:bg-orange-500/10 transition-colors p-2.5 rounded-full ml-1"
              >
                <LogOut size={19} />
              </button>
            )}
          </div>
        </div>

        {/* Titre éditable (sans h-[1em] qui coupait les jambages g/p/y) */}
        <div className="flex items-center gap-3 md:gap-4 w-full">
          <IconPicker currentIcon={activeConfig.icon} onChange={handleIconUpdate} />
          <div className="relative flex items-center flex-grow min-w-0 group">
            <input
              type="text"
              aria-label="Nom de la configuration de sac"
              value={activeConfig.name}
              onChange={(e) => {
                const val = e.target.value;
                updateActiveConfig((c) => ({ ...c, name: val }));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                }
              }}
              onBlur={(e) => void handleNameBlur(e.target.value)}
              className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[var(--text-color)] bg-transparent border border-transparent hover:border-[var(--border-color)] focus:border-[var(--color-primary)] focus:bg-[var(--surface-color)] outline-none px-2.5 py-1 rounded-2xl transition-colors min-w-0 w-full leading-tight"
            />
            <Pencil
              size={16}
              aria-hidden="true"
              className="text-[var(--text-muted)] opacity-40 group-hover:opacity-100 pointer-events-none shrink-0 -ml-7 mr-2"
            />
          </div>
        </div>
      </div>

      {/* ONGLETS MULTI-ÉQUIPIERS */}
      {collaborators.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            type="button"
            onClick={() => setSelectedTabUserId("global")}
            className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition-all shadow-sm flex items-center gap-2 ${
              selectedTabUserId === "global"
                ? "bg-[var(--text-color)] text-[var(--bg-color)]"
                : "bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:border-[var(--text-color)]"
            }`}
          >
            <Users size={15} />
            Pot Commun ({collaborators.length})
          </button>
          {collaborators.map((c) => {
            const label = getUserDisplayName(c.user_id, c.email);
            const initials = label === "Moi" ? "M" : label.slice(0, 2);
            return (
              <button
                key={c.user_id}
                type="button"
                onClick={() => setSelectedTabUserId(c.user_id)}
                className={`px-4 py-2 rounded-full font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-sm ${
                  selectedTabUserId === c.user_id
                    ? "bg-[var(--color-primary)] text-white"
                    : "bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:border-[var(--color-primary)]"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full ${
                    selectedTabUserId === c.user_id ? "bg-white/25" : "bg-[var(--text-color)]/10"
                  } flex items-center justify-center text-[10px] font-black uppercase`}
                >
                  {initials}
                </div>
                {label === "Moi" ? "Mon Sac" : `Sac de ${label}`}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        {/* COLONNE GAUCHE : Métriques & Graphique */}
        <PackAnalytics
          metrics={metrics}
          chartData={chartData}
          isGroupView={collaborators.length > 1 && selectedTabUserId === "global"}
        />

        {/* COLONNE DROITE : Liste des équipements */}
        <div className="lg:w-2/3 flex flex-col">
          <div className="bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl shadow-sm flex flex-col">
            <div className="p-4 sm:p-5 border-b border-[var(--border-color)] flex flex-wrap gap-3 items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--text-color)]">
                  Contenu ({packItems.length})
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Utilisez les icônes goutte (Consommable) et t-shirt (Porté sur soi) pour affiner votre poids de base.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white px-5 py-2.5 rounded-full font-bold hover:brightness-110 active:scale-95 transition-all text-sm shadow-md shadow-[var(--color-primary)]/20 w-full sm:w-auto"
              >
                <Plus size={18} />
                <span>Ajouter</span>
              </button>
            </div>

            <div className="p-3 sm:p-4">
              {packItems.length === 0 ? (
                <div className="text-center py-16 text-[var(--text-muted)]">
                  <p className="font-medium">Ce sac ne contient encore aucun équipement.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {CATEGORIES.map((cat) => {
                    const itemsInCat = packItems.filter((pi) => pi.item?.category === cat);
                    if (itemsInCat.length === 0) return null;
                    const catWeight = itemsInCat.reduce(
                      (sum, pi) => sum + (pi.isWorn ? 0 : (pi.item?.weight ?? 0) * pi.quantity),
                      0
                    );

                    return (
                      <div key={cat} className="flex flex-col gap-2.5">
                        <div className="flex items-center gap-2 px-2 pb-1.5 border-b border-[var(--border-color)] tabular-nums">
                          <span className="text-[var(--text-muted)]">{getCategoryIcon(cat)}</span>
                          <h3 className="font-bold text-sm tracking-wide text-[var(--text-color)]">
                            {cat}
                          </h3>
                          <span className="ml-auto text-[var(--text-color)] font-bold text-xs">
                            {formatWeight(catWeight)}
                          </span>
                        </div>

                        <div className="flex flex-col gap-2">
                          {itemsInCat.map((pi) => {
                            const totalItemWeight = (pi.item?.weight ?? 0) * pi.quantity;
                            const safeImg = sanitizeExternalUrl(pi.item?.image_url);

                            return (
                              <div
                                key={pi.id}
                                className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-3.5 py-3 bg-[var(--bg-color)] rounded-2xl border border-[var(--border-color)] transition-all ${
                                  pi.isWorn ? "opacity-80" : ""
                                }`}
                              >
                                {/* Nom & miniature */}
                                <div className="flex items-center gap-3 overflow-hidden flex-grow min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-[var(--surface-color)] border border-[var(--border-color)] flex-shrink-0 flex items-center justify-center overflow-hidden">
                                    {safeImg ? (
                                      <img
                                        src={safeImg}
                                        alt={pi.item.name}
                                        className="w-full h-full object-cover"
                                      />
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
                                      onClick={() => toggleModifier(pi.id, "isConsumable")}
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
                                      <span className=" sm:inline">Conso</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => toggleModifier(pi.id, "isWorn")}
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
                                      <span className=" sm:inline">Porté</span>
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {collaborators.length > 1 && selectedTabUserId === "global" && (
                                      <select
                                        aria-label="Assigner le porteur"
                                        value={pi.assigned_to || activeConfig.user_id || ""}
                                        onChange={(e) => updateAssignedTo(pi.id, e.target.value)}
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
                                        pi.isWorn
                                          ? "text-[var(--text-muted)] line-through"
                                          : "text-[var(--text-color)]"
                                      }`}
                                    >
                                      {formatWeight(totalItemWeight)}
                                    </div>

                                    <div className="flex items-center bg-[var(--surface-color)] border border-[var(--border-color)] rounded-full p-1 flex-shrink-0">
                                      <button
                                        type="button"
                                        aria-label="Diminuer la quantité"
                                        onClick={() => updateQuantity(pi.id, -1)}
                                        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--bg-color)] text-[var(--text-muted)] hover:text-[var(--text-color)] transition-all disabled:opacity-30"
                                        disabled={pi.quantity <= 1}
                                      >
                                        <Minus size={13} />
                                      </button>
                                      <span className="w-5 text-center font-bold text-xs select-none">
                                        {pi.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label="Augmenter la quantité"
                                        onClick={() => updateQuantity(pi.id, 1)}
                                        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-[var(--bg-color)] text-[var(--text-muted)] hover:text-[var(--text-color)] transition-all"
                                      >
                                        <Plus size={13} />
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      aria-label={`Retirer ${pi.item.name} du sac`}
                                      onClick={() => void removeItem(pi.id)}
                                      className="flex-shrink-0 p-2 text-[var(--text-muted)] rounded-full hover:bg-red-500/10 hover:text-red-500 transition-all"
                                      title="Retirer du sac"
                                    >
                                      <Trash2 size={17} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AddFromInventoryModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        inventoryItems={inventoryItems}
        existingPackItems={activeConfig.items}
        validUserIds={validInventoryOwnerIds}
        showOwnerName={collaborators.length > 1}
        getUserDisplayName={getUserDisplayName}
        onAddItem={(item) => void addItemToPack(item)}
      />
    </div>
  );
}
