import { useEffect, useState } from "react";
import {
  Backpack,
  Box,
  Heart,
  Lock,
  LogOut,
  Mail,
  Map,
  MessageSquare,
  Moon,
  Scale,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/useAuth";
import { useUI } from "../contexts/useUI";
import { translateSupabaseError } from "../lib/authErrors";
import { supabase } from "../lib/supabase";
import { accountService } from "../services/api";
import type { UserStats } from "../types";
import { LegalModal } from "./LegalModal";
import { Modal } from "./Modal";

export function UserMenu({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user, signOut } = useAuth();
  const { toast, confirm } = useUI();
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("peakpacker-theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  const [stats, setStats] = useState<UserStats>({ items: 0, bags: 0, bivouacs: 0 });
  const [newPassword, setNewPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [currency, setCurrency] = useState(() => localStorage.getItem("preferred_devise") || "€");
  const [language, setLanguage] = useState(() => localStorage.getItem("preferred_language") || "fr");

  useEffect(() => {
    if (!isOpen || !user?.id) return;
    let active = true;
    accountService
      .fetchStats(user.id)
      .then((nextStats) => {
        if (active) setStats(nextStats);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, [isOpen, user?.id]);

  const toggleTheme = (newTheme: "light" | "dark") => {
    setTheme(newTheme);
    localStorage.setItem("peakpacker-theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
    document
      .getElementById("theme-color-meta")
      ?.setAttribute("content", newTheme === "dark" ? "#0a0a0a" : "#ffffff");
    window.dispatchEvent(new Event("theme_updated"));
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast({ message: "Le mot de passe doit contenir au moins 6 caractères.", type: "error" });
      return;
    }
    setIsLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsLoading(false);

    if (error) {
      toast({ message: translateSupabaseError(error, "Erreur lors de la modification."), type: "error" });
    } else {
      toast({ message: "Mot de passe mis à jour avec succès !", type: "success" });
      setNewPassword("");
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newEmail.includes("@")) {
      toast({ message: "Veuillez entrer une adresse email valide.", type: "error" });
      return;
    }
    setIsEmailLoading(true);
    const { error } = await supabase.auth.updateUser({ email: newEmail });
    setIsEmailLoading(false);

    if (error) {
      toast({
        message: translateSupabaseError(error, "Erreur lors de la modification de l'email."),
        type: "error",
      });
    } else {
      toast({ message: "Veuillez confirmer le lien envoyé à votre nouvelle adresse !", type: "success" });
      setNewEmail("");
    }
  };

  const handleDeleteAccount = () => {
    confirm({
      title: "Suppression de compte",
      message:
        "Êtes-vous sûr de vouloir supprimer définitivement votre compte et tout votre équipement ? Cette action est irréversible.",
      confirmText: "Supprimer",
      variant: "danger",
      onConfirm: async () => {
        if (!user) return;
        const { fullAccountDeleted } = await accountService.deleteOwnAccount(user.id);
        if (fullAccountDeleted) {
          toast({ message: "Votre compte et toutes vos données ont été supprimés.", type: "success" });
        } else {
          toast({
            message:
              "Vos équipements, sacs et bivouacs ont été effacés. Exécutez supabase/schema.sql (fonction delete_user) ou contactez le support pour supprimer l'identifiant Auth.",
            type: "info",
            duration: 6000,
          });
        }
        await signOut();
      },
    });
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        labelledBy="user-menu-title"
        maxWidthClass="max-w-md px-0 sm:px-4"
        panelClassName="h-[100dvh] sm:h-auto sm:max-h-[88vh] rounded-none sm:rounded-3xl !bg-[var(--bg-color)]"
      >
        <div className="flex p-6 flex-col gap-6 flex-grow overflow-y-auto overscroll-contain">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-4 shrink-0">
            <h2
              id="user-menu-title"
              className="text-2xl font-bold text-[var(--text-color)] tracking-tight flex items-center gap-3"
            >
              <Settings size={26} className="text-[var(--color-primary)]" />
              Mon Espace
            </h2>
            <button
              type="button"
              aria-label="Fermer Mon Espace"
              onClick={onClose}
              className="p-2 text-[var(--text-muted)] hover:bg-[var(--surface-color)] rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Dashboard */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Tableau de bord
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col gap-1 items-center justify-center text-center">
                <Box size={19} className="text-[var(--color-primary)] mb-1" />
                <span className="text-xl font-black text-[var(--color-primary)] tabular-nums">
                  {stats.items}
                </span>
                <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  {stats.items <= 1 ? "Objet" : "Objets"}
                </span>
              </div>
              <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col gap-1 items-center justify-center text-center">
                <Backpack size={19} className="text-[var(--text-muted)] mb-1" />
                <span className="text-xl font-black text-[var(--text-color)] tabular-nums">
                  {stats.bags}
                </span>
                <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  {stats.bags <= 1 ? "Sac" : "Sacs"}
                </span>
              </div>
              <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col gap-1 items-center justify-center text-center">
                <Map size={19} className="text-[var(--text-muted)] mb-1" />
                <span className="text-xl font-black text-[var(--text-color)] tabular-nums">
                  {stats.bivouacs}
                </span>
                <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  {stats.bivouacs <= 1 ? "Nuit" : "Nuits"}
                </span>
              </div>
            </div>
          </div>

          {/* Apparence */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Apparence
            </h3>
            <div className="flex bg-[var(--surface-color)] border border-[var(--border-color)] p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => toggleTheme("light")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  theme === "light"
                    ? "bg-[var(--bg-color)] shadow-sm text-[var(--text-color)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
                }`}
              >
                <Sun size={17} />
                Clair
              </button>
              <button
                type="button"
                onClick={() => toggleTheme("dark")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  theme === "dark"
                    ? "bg-[var(--bg-color)] shadow-sm text-[var(--text-color)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-color)]"
                }`}
              >
                <Moon size={17} />
                Sombre
              </button>
            </div>
          </div>

          {/* Préférences */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Préférences
            </h3>
            <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="pref-currency" className="text-xs text-[var(--text-muted)] font-medium">
                  Devise
                </label>
                <select
                  id="pref-currency"
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    localStorage.setItem("preferred_devise", e.target.value);
                    window.dispatchEvent(new Event("currency_updated"));
                  }}
                  className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl py-2.5 px-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none text-[var(--text-color)] font-bold cursor-pointer"
                >
                  <option value="€">€ (EUR)</option>
                  <option value="$">$ (USD)</option>
                  <option value="£">£ (GBP)</option>
                  <option value="CHF">CHF</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="pref-language" className="text-xs text-[var(--text-muted)] font-medium">
                  Langue
                </label>
                <select
                  id="pref-language"
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    localStorage.setItem("preferred_language", e.target.value);
                  }}
                  className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl py-2.5 px-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none text-[var(--text-color)] font-bold cursor-pointer"
                >
                  <option value="fr">Français</option>
                  <option value="en" disabled>
                    Anglais (Bientôt)
                  </option>
                </select>
              </div>
            </div>
          </div>

          {/* Soutien & Retours */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Soutien &amp; Retours
            </h3>
            <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col gap-3">
              <a
                href="https://docs.google.com/forms/d/e/1FAIpQLScXQKzuu2GPzf78v1-65a_znAyA4dzbiUadjHXjEFzU3wSYjg/viewform?usp=publish-editor"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 bg-[var(--bg-color)] border border-[var(--border-color)] p-3 rounded-xl hover:border-[var(--color-primary)] transition-colors group"
              >
                <MessageSquare
                  size={18}
                  className="text-[var(--text-muted)] group-hover:text-[var(--color-primary)] transition-colors"
                />
                <span className="text-sm font-bold text-[var(--text-color)] group-hover:text-[var(--color-primary)] transition-colors">
                  Avis &amp; Bugs
                </span>
              </a>

              <a
                href="https://ko-fi.com/peakpacker"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 bg-[var(--color-primary)] p-3 rounded-xl hover:brightness-110 transition-all group shadow-md shadow-[var(--color-primary)]/20"
              >
                <Heart size={18} className="text-white fill-white group-hover:scale-110 transition-transform" />
                <span className="text-sm font-bold text-white">Soutenir PeakPacker</span>
              </a>
            </div>
          </div>

          {/* Mon Compte */}
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Mon Compte
            </h3>
            <div className="bg-[var(--surface-color)] border border-[var(--border-color)] p-4 rounded-2xl flex flex-col gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-[var(--text-muted)] font-medium mb-1">Email connecté</span>
                <span className="text-sm font-bold text-[var(--text-color)] truncate">{user?.email}</span>
              </div>

              <div className="w-full h-px bg-[var(--border-color)]" />

              <form onSubmit={handleUpdateEmail} className="flex flex-col gap-2">
                <label htmlFor="user-new-email" className="text-xs text-[var(--text-muted)] font-medium">
                  Modifier l&apos;adresse email
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="user-new-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Nouvelle adresse email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl py-2.5 pl-9 pr-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none text-[var(--text-color)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isEmailLoading || !newEmail}
                  className="bg-[var(--text-color)] text-[var(--bg-color)] text-sm font-bold py-2.5 rounded-xl hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  Changer l&apos;email
                </button>
              </form>

              <div className="w-full h-px bg-[var(--border-color)] opacity-50" />

              <form onSubmit={handleUpdatePassword} className="flex flex-col gap-2">
                <label htmlFor="user-new-password" className="text-xs text-[var(--text-muted)] font-medium">
                  Modifier le mot de passe
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="user-new-password"
                    name="new-password"
                    type="password"
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Nouveau mot de passe (6+ caractères)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl py-2.5 pl-9 pr-3 text-base sm:text-sm focus:border-[var(--color-primary)] outline-none text-[var(--text-color)]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !newPassword}
                  className="bg-[var(--text-color)] text-[var(--bg-color)] text-sm font-bold py-2.5 rounded-xl hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  Mettre à jour
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 border-t border-[var(--border-color)] flex flex-col gap-3 shrink-0 bg-[var(--bg-color)]">
          <button
            type="button"
            onClick={async () => {
              onClose();
              await signOut();
            }}
            className="w-full flex items-center justify-center gap-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 font-bold py-3.5 rounded-2xl transition-all"
          >
            <LogOut size={19} />
            Se déconnecter
          </button>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setIsLegalOpen(true)}
              className="text-xs text-[var(--text-muted)] hover:underline hover:text-[var(--color-primary)] flex items-center gap-1"
            >
              <Scale size={12} />
              Mentions légales &amp; RGPD
            </button>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="text-xs text-[var(--text-muted)] hover:underline hover:text-red-500"
            >
              Supprimer mon compte
            </button>
          </div>
        </div>
      </Modal>
      <LegalModal isOpen={isLegalOpen} onClose={() => setIsLegalOpen(false)} />
    </>
  );
}
