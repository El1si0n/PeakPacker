import { Lock, Mail, Scale, Server, ShieldCheck, X } from "lucide-react";
import { Modal } from "./Modal";

export function LegalModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="legal-modal-title"
      maxWidthClass="max-w-2xl px-4"
      panelClassName="rounded-3xl max-h-[85vh]"
    >
      {/* Header */}
      <div className="p-6 border-b border-[var(--border-color)] flex items-center justify-between shrink-0 bg-[var(--surface-color)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center">
            <Scale size={22} />
          </div>
          <div>
            <h2 id="legal-modal-title" className="text-xl font-bold text-[var(--text-color)]">
              Mentions Légales &amp; Confidentialité
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Conformité RGPD &amp; LCEN — PeakPacker</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Fermer les mentions légales"
          onClick={onClose}
          className="p-2 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-color)] hover:text-[var(--text-color)] transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* Body */}
      <div className="p-6 overflow-y-auto flex flex-col gap-6 text-sm text-[var(--text-color)] leading-relaxed">
        <section className="flex flex-col gap-2">
          <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
            <Mail size={16} /> 1. Éditeur de l&apos;application
          </h3>
          <p className="text-[var(--text-muted)]">
            L&apos;application web <strong>PeakPacker</strong> (
            <code className="text-[var(--text-color)]">peakpacker.elision.dev</code>) est éditée à titre personnel et non commercial par{" "}
            <strong>Elision</strong>.
          </p>
          <p className="text-[var(--text-muted)]">
            Contact :{" "}
            <a
              href="mailto:elision10.0@gmail.com"
              className="text-[var(--color-primary)] font-semibold hover:underline"
            >
              elision10.0@gmail.com
            </a>
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
            <Server size={16} /> 2. Hébergement &amp; Infrastructure
          </h3>
          <ul className="list-disc list-inside text-[var(--text-muted)] flex flex-col gap-1">
            <li>
              <strong>Interface Web (Frontend) :</strong> Auto-hébergée sur infrastructure privée (Coolify PaaS) sécurisée via le réseau{" "}
              <em>Cloudflare, Inc.</em>
            </li>
            <li>
              <strong>Base de données &amp; Authentification :</strong> <em>Supabase, Inc.</em> (stockage chiffré et isolé par utilisateur via politiques Row-Level Security).
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
            <ShieldCheck size={16} /> 3. Protection des données personnelles (RGPD)
          </h3>
          <p className="text-[var(--text-muted)]">
            PeakPacker applique le principe de minimisation des données. Aucune donnée n&apos;est vendue, cédée ou utilisée à des fins publicitaires :
          </p>
          <ul className="list-disc list-inside text-[var(--text-muted)] flex flex-col gap-1">
            <li>
              <strong>Compte utilisateur :</strong> Seule votre adresse e-mail et votre mot de passe haché (géré par Supabase Auth) sont enregistrés pour vous permettre de retrouver votre matériel sur tous vos appareils.
            </li>
            <li>
              <strong>Inventaire, Sacs &amp; Bivouacs :</strong> Vos équipements, listes et coordonnées GPS de bivouac restent strictement privés, sauf lorsque vous choisissez volontairement de partager un sac avec des collaborateurs ou via un lien public.
            </li>
            <li>
              <strong>Stockage local &amp; Services cartographiques :</strong> L&apos;application utilise le stockage local de votre navigateur (session, thème, devise, cache hors-ligne) ainsi que les fonds de carte OpenStreetMap / CARTO / Esri et les icônes de marques publiques. Aucun traceur publicitaire ou analytique n&apos;est utilisé.
            </li>
          </ul>
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="font-bold text-base flex items-center gap-2 text-[var(--color-primary)]">
            <Lock size={16} /> 4. Vos droits (Accès, Modification, Suppression)
          </h3>
          <p className="text-[var(--text-muted)]">
            Conformément au RGPD, vous disposez d&apos;un droit d&apos;accès, de rectification et d&apos;effacement de vos données. Vous pouvez à tout moment exporter votre inventaire en CSV ou{" "}
            <strong>supprimer définitivement votre compte et l&apos;intégralité de vos données</strong> depuis le menu{" "}
            <em>Mon Espace &rarr; Supprimer mon compte</em>, ou en écrivant à{" "}
            <a
              href="mailto:elision10.0@gmail.com"
              className="text-[var(--color-primary)] font-semibold hover:underline"
            >
              elision10.0@gmail.com
            </a>
            .
          </p>
        </section>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-[var(--border-color)] bg-[var(--bg-color)] flex justify-end shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-white font-bold text-sm hover:brightness-110 transition-all"
        >
          Fermer
        </button>
      </div>
    </Modal>
  );
}
