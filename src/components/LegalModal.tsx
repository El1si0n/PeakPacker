import { X, ShieldCheck, Scale, Mail, Server, Lock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function LegalModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            className="bg-[var(--surface-color)] border border-[var(--border-color)] rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl relative z-10 overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 border-b border-[var(--border-color)] flex items-center justify-between shrink-0 bg-[var(--surface-color)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center">
                  <Scale size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--text-color)]">Mentions Légales & Confidentialité</h2>
                  <p className="text-xs text-[var(--text-muted)]">Conformité RGPD & LCEN — PeakPacker</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-color)] hover:text-[var(--text-color)] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex flex-col gap-6 text-sm text-[var(--text-color)] leading-relaxed">
              {/* 1. Éditeur */}
              <section className="flex flex-col gap-2">
                <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
                  <Mail size={16} /> 1. Éditeur de l'application
                </h3>
                <p className="text-[var(--text-muted)]">
                  L'application web <strong>PeakPacker</strong> (<code className="text-[var(--text-color)]">peakpacker.elision.dev</code>) est éditée à titre personnel et non commercial par <strong>Elision</strong>.
                </p>
                <p className="text-[var(--text-muted)]">
                  Contact :{" "}
                  <a href="mailto:elision10.0@gmail.com" className="text-[var(--color-primary)] font-semibold hover:underline">
                    elision10.0@gmail.com
                  </a>
                </p>
              </section>

              {/* 2. Hébergement */}
              <section className="flex flex-col gap-2">
                <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
                  <Server size={16} /> 2. Hébergement & Infrastructure
                </h3>
                <ul className="list-disc list-inside text-[var(--text-muted)] flex flex-col gap-1">
                  <li>
                    <strong>Interface Web (Frontend) :</strong> Auto-hébergée sur infrastructure privée (Coolify PaaS) sécurisée via le réseau <em>Cloudflare, Inc.</em>
                  </li>
                  <li>
                    <strong>Base de données & Authentification :</strong> <em>Supabase, Inc.</em> (stockage chiffré et isolé par utilisateur via politiques Row-Level Security).
                  </li>
                </ul>
              </section>

              {/* 3. Données personnelles (RGPD) */}
              <section className="flex flex-col gap-2">
                <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
                  <ShieldCheck size={16} /> 3. Protection des données personnelles (RGPD)
                </h3>
                <p className="text-[var(--text-muted)]">
                  PeakPacker applique le principe de minimisation des données. Aucune donnée n'est vendue, cédée ou utilisée à des fins publicitaires :
                </p>
                <ul className="list-disc list-inside text-[var(--text-muted)] flex flex-col gap-1">
                  <li>
                    <strong>Compte utilisateur :</strong> Seule votre adresse e-mail et votre mot de passe haché (géré par Supabase Auth) sont enregistrés pour vous permettre de retrouver votre matériel sur tous vos appareils.
                  </li>
                  <li>
                    <strong>Inventaire, Sacs & Bivouacs :</strong> Vos équipements, listes et coordonnées GPS de bivouac restent strictement privés, sauf lorsque vous choisissez volontairement de partager un sac avec des collaborateurs ou via un lien public.
                  </li>
                  <li>
                    <strong>Stockage local (Cookies / LocalStorage) :</strong> L'application utilise uniquement le stockage local de votre navigateur pour conserver votre session active, votre thème (clair/sombre), votre devise et le cache hors-ligne. Aucun traceur publicitaire ou analytique tiers n'est utilisé.
                  </li>
                </ul>
              </section>

              {/* 4. Droits & Suppression */}
              <section className="flex flex-col gap-2">
                <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
                  <Lock size={16} /> 4. Vos droits (Accès, Modification, Suppression)
                </h3>
                <p className="text-[var(--text-muted)]">
                  Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez d'un droit d'accès, de rectification et d'effacement de vos données. Vous pouvez à tout moment exporter votre inventaire en CSV ou <strong>supprimer définitivement votre compte et l'intégralité de vos données</strong> depuis le menu <em>Mon Espace &rarr; Supprimer mon compte</em>, ou en écrivant à{" "}
                  <a href="mailto:elision10.0@gmail.com" className="text-[var(--color-primary)] font-semibold hover:underline">
                    elision10.0@gmail.com
                  </a>.
                </p>
              </section>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-color)] flex justify-end shrink-0">
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-white font-bold text-sm hover:brightness-110 transition-all"
              >
                Fermer
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
