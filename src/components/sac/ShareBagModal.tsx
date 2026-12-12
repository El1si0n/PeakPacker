import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useUI } from "../../contexts/useUI";
import { translateSupabaseError } from "../../lib/authErrors";
import { bagsService, shareService } from "../../services/api";
import type { PackConfig, PackItem } from "../../types";
import { Modal } from "../Modal";

interface ShareBagModalProps {
  isOpen: boolean;
  onClose: () => void;
  bag: PackConfig;
  currentUserId: string;
  itemsToPublish: ReadonlyArray<PackItem>;
  onInviteTokenUpdated: (newToken: string) => void;
}

interface PublishedPackSummary {
  id: string;
  name: string;
  created_at: string;
}

export function ShareBagModal({
  isOpen,
  onClose,
  bag,
  currentUserId,
  itemsToPublish,
  onInviteTokenUpdated,
}: ShareBagModalProps) {
  const { toast } = useUI();
  const [publishedPacks, setPublishedPacks] = useState<PublishedPackSummary[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isOwner = bag.user_id === currentUserId;
  const inviteToken = bag.invite_token || bag.id;
  const inviteUrl = `${window.location.origin}/sac?join=${inviteToken}`;
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!isOpen || !currentUserId) return;
    let active = true;
    shareService
      .fetchUserPublishedPacks(currentUserId)
      .then((rows) => {
        if (active) setPublishedPacks(rows);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [isOpen, currentUserId]);

  const copyText = async (url: string, key: string, message: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedKey(key);
    toast({ message, type: "success" });
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2200);
  };

  const handleNativeShare = async (url: string, title: string) => {
    if (!canNativeShare) return;
    try {
      await navigator.share({ title, url });
    } catch {
      // L'utilisateur a fermé la feuille de partage native
    }
  };

  const handleRotateToken = async () => {
    if (!isOwner) return;
    setIsRotating(true);
    try {
      const nextToken = await bagsService.regenerateInviteToken(bag.id);
      onInviteTokenUpdated(nextToken);
      toast({
        message: "Nouveau lien généré. Les anciens liens d'invitation sont révoqués.",
        type: "success",
      });
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Impossible de régénérer le lien."),
        type: "error",
      });
    } finally {
      setIsRotating(false);
    }
  };

  const handlePublishSnapshot = async () => {
    if (itemsToPublish.length === 0) {
      toast({ message: "Ajoutez au moins un équipement avant de publier.", type: "info" });
      return;
    }
    setIsPublishing(true);
    try {
      const shareId = await shareService.publishPack(currentUserId, bag.name, itemsToPublish);
      const shareUrl = `${window.location.origin}/share/${shareId}`;
      await navigator.clipboard.writeText(shareUrl);
      const fresh = await shareService.fetchUserPublishedPacks(currentUserId);
      setPublishedPacks(fresh);
      setCopiedKey(shareId);
      toast({
        message: "Lien public en lecture seule généré et copié !",
        type: "success",
      });
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Erreur lors de la création du lien public."),
        type: "error",
      });
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDeleteSnapshot = async (shareId: string) => {
    try {
      await shareService.deletePublishedPack(shareId);
      setPublishedPacks((prev) => prev.filter((p) => p.id !== shareId));
      toast({ message: "Lien public révoqué." });
    } catch (err) {
      toast({
        message: translateSupabaseError(err, "Impossible de supprimer ce lien."),
        type: "error",
      });
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="share-bag-modal-title"
      maxWidthClass="max-w-lg px-3 sm:px-4"
      panelClassName="rounded-3xl max-h-[88vh]"
    >
      <div className="p-5 sm:p-6 border-b border-[var(--border-color)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--color-primary)]/12 text-[var(--color-primary)] flex items-center justify-center">
            <Share2 size={20} />
          </div>
          <div>
            <h2 id="share-bag-modal-title" className="text-lg sm:text-xl font-bold leading-tight">
              Partager « {bag.name} »
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Collaboration temps réel ou vitrine en lecture seule
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Fermer la fenêtre de partage"
          onClick={onClose}
          className="p-2 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-color)] transition-colors"
        >
          <X size={19} />
        </button>
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-6 overflow-y-auto overscroll-contain">
        {/* 1. Collaboration équipe */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-[var(--color-primary)]" />
              <h3 className="text-sm font-bold text-[var(--text-color)]">
                Collaboration Équipe (Temps réel)
              </h3>
            </div>
            {isOwner && (
              <button
                type="button"
                disabled={isRotating}
                onClick={() => void handleRotateToken()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--color-primary)] transition-colors disabled:opacity-50"
                title="Révoquer l'ancien lien et générer un nouveau jeton"
              >
                <RefreshCw size={13} className={isRotating ? "animate-spin" : ""} />
                Régénérer le lien
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Invitez vos coéquipiers à rejoindre ce sac pour répartir le matériel commun (tente,
            réchaud, pharmacie) en direct.
          </p>

          <div className="flex items-center gap-2 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-2xl p-2 pl-3.5">
            <input
              type="text"
              readOnly
              aria-label="Lien d'invitation collaboratif"
              value={inviteUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="bg-transparent text-xs font-mono text-[var(--text-color)] flex-grow min-w-0 outline-none truncate"
            />
            {canNativeShare && (
              <button
                type="button"
                aria-label="Partager le lien d'invitation"
                onClick={() => void handleNativeShare(inviteUrl, `Rejoindre ${bag.name}`)}
                className="h-9 px-3 rounded-xl bg-[var(--surface-color)] border border-[var(--border-color)] text-xs font-bold text-[var(--text-color)] hover:border-[var(--color-primary)] transition-colors shrink-0"
              >
                Partager
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                void copyText(inviteUrl, "invite", "Lien d'invitation collaboratif copié !")
              }
              className="h-9 px-3.5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all shrink-0"
            >
              {copiedKey === "invite" ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey === "invite" ? "Copié" : "Copier"}
            </button>
          </div>
        </section>

        <div className="w-full h-px bg-[var(--border-color)]" />

        {/* 2. Lien public en lecture seule */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-[var(--color-primary)]" />
            <h3 className="text-sm font-bold text-[var(--text-color)]">
              Vitrine Publique (Lecture seule)
            </h3>
          </div>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Créez un aperçu public consultable sans compte (idéal pour forums, Reddit Ultralight ou
            vos proches) avec graphique et détail des poids.
          </p>

          <button
            type="button"
            disabled={isPublishing || itemsToPublish.length === 0}
            onClick={() => void handlePublishSnapshot()}
            className="w-full h-11 rounded-2xl bg-[var(--text-color)] text-[var(--bg-color)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-45 transition-all"
          >
            {isPublishing ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />}
            <span>Générer &amp; copier un nouveau lien public ({itemsToPublish.length} objets)</span>
          </button>

          {publishedPacks.length > 0 && (
            <div className="flex flex-col gap-2 mt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Vos liens publics actifs ({publishedPacks.length})
              </span>
              <div className="flex flex-col gap-2 max-h-44 overflow-y-auto pr-1">
                {publishedPacks.map((pub) => {
                  const pubUrl = `${window.location.origin}/share/${pub.id}`;
                  return (
                    <div
                      key={pub.id}
                      className="flex items-center justify-between gap-2 bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex flex-col">
                        <span className="font-bold text-[var(--text-color)] truncate">
                          {pub.name}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] tabular-nums">
                          Publié le {new Date(pub.created_at).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Copier le lien public ${pub.name}`}
                          onClick={() => void copyText(pubUrl, pub.id, "Lien public copié !")}
                          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--surface-color)] transition-colors"
                          title="Copier le lien"
                        >
                          {copiedKey === pub.id ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                        <a
                          href={pubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ouvrir l'aperçu public ${pub.name}`}
                          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--surface-color)] transition-colors"
                          title="Ouvrir dans un nouvel onglet"
                        >
                          <ExternalLink size={14} />
                        </a>
                        <button
                          type="button"
                          aria-label={`Révoquer le lien public ${pub.name}`}
                          onClick={() => void handleDeleteSnapshot(pub.id)}
                          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors"
                          title="Révoquer ce lien public"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </Modal>
  );
}
