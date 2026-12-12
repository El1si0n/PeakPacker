import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  Copy,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AddFromInventoryModal } from "../components/sac/AddFromInventoryModal";
import { IconPicker } from "../components/sac/IconPicker";
import { PackAnalytics } from "../components/sac/PackAnalytics";
import { SacItemRow } from "../components/sac/SacItemRow";
import { SacListView } from "../components/sac/SacListView";
import { ShareBagModal } from "../components/sac/ShareBagModal";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { getCategoryIcon } from "../lib/icons";
import {
  calculateCategoryBreakdown,
  calculatePackMetrics,
  formatWeight,
} from "../lib/packMetrics";
import { bagsService } from "../services/api";
import { CATEGORIES, type BagCollaborator, type Item, type PackConfig } from "../types";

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
  const [showShareModal, setShowShareModal] = useState(false);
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
    if (user?.id) void loadData(user.id);
  }, [user?.id, loadData]);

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
        toast({ message: "Vous avez rejoint la configuration d'expédition !", type: "success" });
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

  useEffect(() => {
    if (!activeConfig?.id || !user?.id) return;
    return bagsService.subscribeToBag(activeConfig.id, () => {
      void loadData(user.id);
    });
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
    activeConfig.collaborators?.forEach((c) => map.set(c.user_id, c));
    return Array.from(map.values());
  }, [activeConfig, user]);

  const packItems = useMemo(() => {
    if (!activeConfig) return [];
    const validItems = activeConfig.items.filter((i) => Boolean(i.item));
    if (selectedTabUserId === "global") return validItems;
    return validItems.filter((i) => (i.assigned_to || activeConfig.user_id) === selectedTabUserId);
  }, [activeConfig, selectedTabUserId]);

  const metrics = useMemo(() => calculatePackMetrics(packItems), [packItems]);
  const chartData = useMemo(() => calculateCategoryBreakdown(packItems, false), [packItems]);

  const getUserDisplayName = (userId?: string, fallbackEmail?: string | null) => {
    if (!userId) return "Utilisateur";
    if (userId === user?.id) return "Moi";
    if (fallbackEmail) return fallbackEmail.split("@")[0] || "Utilisateur";
    const col = collaborators.find((c) => c.user_id === userId);
    return col?.email?.split("@")[0] || "Utilisateur";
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

  if (!selectedConfigId || (!activeConfig && !loading)) {
    return (
      <SacListView
        configs={configs}
        loading={loading}
        onCreateBag={() => void handleCreateBag()}
        onSelectBag={(bagId) => {
          setSelectedTabUserId("global");
          navigate(`/sac/${bagId}`);
        }}
      />
    );
  }

  if (!activeConfig) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  const toggleModifier = (bagItemId: string, field: "isConsumable" | "isWorn") => {
    const target = activeConfig.items.find((pi) => pi.id === bagItemId);
    if (!target) return;

    const nextValue = !target[field];
    const nextConsumable = field === "isConsumable" ? nextValue : nextValue ? false : target.isConsumable;
    const nextWorn = field === "isWorn" ? nextValue : nextValue ? false : target.isWorn;

    updateActiveConfig((c) => ({
      ...c,
      items: c.items.map((pi) =>
        pi.id === bagItemId ? { ...pi, isConsumable: nextConsumable, isWorn: nextWorn } : pi
      ),
    }));

    void bagsService
      .updateBagItem(bagItemId, { is_consumable: nextConsumable, is_worn: nextWorn })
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

  const removeItem = (bagItemId: string) => {
    updateActiveConfig((c) => ({ ...c, items: c.items.filter((p) => p.id !== bagItemId) }));
    void bagsService.removeBagItem(bagItemId).catch(console.error);
  };

  const handleTrashOrLeaveBag = () => {
    const isOwner = activeConfig.user_id === user?.id;
    confirm({
      title: isOwner ? "Supprimer la configuration ?" : "Quitter la configuration ?",
      message: isOwner
        ? `Êtes-vous sûr de vouloir supprimer "${activeConfig.name}" ? Vos équipements resteront dans votre inventaire.`
        : "Êtes-vous sûr de vouloir quitter cette configuration de sac partagée ?",
      confirmText: isOwner ? "Supprimer" : "Quitter",
      variant: "danger",
      onConfirm: async () => {
        if (!user) return;
        if (isOwner) {
          await bagsService.deleteBag(activeConfig.id);
        } else {
          await bagsService.leaveBag(activeConfig.id, user.id);
        }
        setConfigs((prev) => prev.filter((c) => c.id !== activeConfig.id));
        navigate("/sac");
        toast({ message: isOwner ? "Configuration supprimée." : "Vous avez quitté la configuration." });
      },
    });
  };

  const handleDuplicateBag = async () => {
    if (!user) return;
    try {
      const newBagId = await bagsService.duplicateBag(user.id, user.email || "", activeConfig);
      await loadData(user.id);
      setSelectedTabUserId("global");
      navigate(`/sac/${newBagId}`);
      toast({ message: `Configuration "${activeConfig.name}" dupliquée !`, type: "success" });
    } catch (e) {
      toast({ message: translateSupabaseError(e, "Erreur lors de la duplication."), type: "error" });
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
      const created = await bagsService.addItemToBag(activeConfig.id, item.id, targetUserId);
      updateActiveConfig((c) => ({ ...c, items: [...c.items, created] }));
    } catch (err) {
      toast({ message: translateSupabaseError(err, "Impossible d'ajouter cet équipement."), type: "error" });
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
              onClick={() => void handleDuplicateBag()}
              aria-label="Dupliquer cette configuration"
              title="Dupliquer cette configuration"
              className="text-[var(--text-muted)] bg-[var(--surface-color)] border border-[var(--border-color)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors px-3.5 py-2 rounded-full font-bold flex items-center gap-2 text-xs sm:text-sm shadow-sm"
            >
              <Copy size={15} />
              <span className="hidden sm:inline">Dupliquer</span>
            </button>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              aria-label="Partager ou inviter des coéquipiers"
              className="text-white bg-[var(--color-primary)] hover:brightness-110 transition-all px-4 py-2 rounded-full font-bold flex items-center gap-2 text-xs sm:text-sm shadow-md shadow-[var(--color-primary)]/20"
            >
              <Share2 size={15} />
              <span>Partager</span>
            </button>
            <button
              type="button"
              onClick={handleTrashOrLeaveBag}
              aria-label={
                activeConfig.user_id === user?.id ? "Supprimer la configuration" : "Quitter la configuration"
              }
              className="text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors p-2.5 rounded-full ml-0.5"
            >
              {activeConfig.user_id === user?.id ? <Trash2 size={19} /> : <LogOut size={19} />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 md:gap-4 w-full">
          <IconPicker
            currentIcon={activeConfig.icon}
            onChange={(newIcon) => {
              updateActiveConfig((c) => ({ ...c, icon: newIcon }));
              void bagsService.updateBag(activeConfig.id, { icon: newIcon }).catch(console.error);
            }}
          />
          <div className="relative flex items-center flex-grow min-w-0 group">
            <input
              type="text"
              aria-label="Nom de la configuration de sac"
              value={activeConfig.name}
              onChange={(e) => updateActiveConfig((c) => ({ ...c, name: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const cleanName = e.target.value.trim() || "Nouvelle Expédition";
                updateActiveConfig((c) => ({ ...c, name: cleanName }));
                void bagsService.updateBag(activeConfig.id, { name: cleanName }).catch(console.error);
              }}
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

      {/* BARRE COMPACTE COLLANTE MOBILE (POIDS EN DIRECT) */}
      {packItems.length > 0 && (
        <div className="lg:hidden sticky top-3 z-30 mb-5 bg-[var(--surface-color)]/90 backdrop-blur-xl border border-[var(--border-color)] rounded-2xl px-4 py-2.5 shadow-lg flex items-center justify-between gap-2 tabular-nums">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Base
            </span>
            <span className="text-sm font-black text-[var(--text-color)]">
              {formatWeight(metrics.base)}
            </span>
          </div>
          <div className="w-px h-6 bg-[var(--border-color)]" />
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Conso
            </span>
            <span className="text-sm font-bold text-blue-500">
              {formatWeight(metrics.consumable)}
            </span>
          </div>
          <div className="w-px h-6 bg-[var(--border-color)]" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Sur le dos
            </span>
            <span className="text-base font-black text-[var(--color-primary)]">
              {formatWeight(metrics.totalOnBack)}
            </span>
          </div>
        </div>
      )}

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
                {label === "Moi" ? "Mon Sac" : `Sac de ${label}`}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        <PackAnalytics
          metrics={metrics}
          chartData={chartData}
          isGroupView={collaborators.length > 1 && selectedTabUserId === "global"}
        />

        <div className="lg:w-2/3 flex flex-col">
          <div className="bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl shadow-sm flex flex-col">
            <div className="p-4 sm:p-5 border-b border-[var(--border-color)] flex flex-wrap gap-3 items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[var(--text-color)] tabular-nums">
                  Contenu ({packItems.length})
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Activez « Conso » ou « Porté » sur n&apos;importe quel objet pour affiner votre poids de base.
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
                <div className="text-center py-14 px-4 flex flex-col items-center gap-4 text-[var(--text-muted)]">
                  <p className="font-medium text-sm">Ce sac ne contient encore aucun équipement.</p>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-white font-bold text-xs sm:text-sm shadow-md shadow-[var(--color-primary)]/20 hover:brightness-110 transition-all"
                  >
                    <Plus size={16} /> Ajouter depuis mon inventaire
                  </button>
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
                          {itemsInCat.map((pi) => (
                            <SacItemRow
                              key={pi.id}
                              packItem={pi}
                              collaborators={collaborators}
                              bagOwnerId={activeConfig.user_id}
                              showCarrierSelect={
                                collaborators.length > 1 && selectedTabUserId === "global"
                              }
                              getUserDisplayName={getUserDisplayName}
                              onToggleModifier={toggleModifier}
                              onUpdateQuantity={updateQuantity}
                              onUpdateAssignedTo={updateAssignedTo}
                              onRemoveItem={removeItem}
                            />
                          ))}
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

      {user && (
        <ShareBagModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          bag={activeConfig}
          currentUserId={user.id}
          itemsToPublish={packItems}
          onInviteTokenUpdated={(nextToken) =>
            updateActiveConfig((c) => ({ ...c, invite_token: nextToken }))
          }
        />
      )}
    </div>
  );
}
