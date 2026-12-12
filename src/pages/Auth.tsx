import { useState } from "react";
import { Loader2, Moon, Mountain, Sun } from "lucide-react";
import { LegalModal } from "../components/LegalModal";
import { translateSupabaseError } from "../lib/authErrors";
import { supabase } from "../lib/supabase";

export default function Auth() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"
  );

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("peakpacker-theme", next);
    document.documentElement.setAttribute("data-theme", next);
    document
      .getElementById("theme-color-meta")
      ?.setAttribute("content", next === "dark" ? "#0a0a0a" : "#ffffff");
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      setMessage({ type: "error", text: "Veuillez entrer votre adresse email." });
      return;
    }
    setLoading(true);
    setMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    setLoading(false);
    if (error) {
      setMessage({ type: "error", text: translateSupabaseError(error) });
    } else {
      setMessage({ type: "success", text: "Lien de réinitialisation envoyé par email !" });
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            // Préserve d'éventuels paramètres d'invitation (?join=...) après confirmation email
            emailRedirectTo: window.location.href,
          },
        });
        if (error) throw error;
        setMessage({ type: "success", text: "Vérifiez vos emails pour confirmer votre compte !" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (err: unknown) {
      setMessage({ type: "error", text: translateSupabaseError(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-color)] flex flex-col justify-center items-center p-4 relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Activer le thème clair" : "Activer le thème sombre"}
        title={theme === "dark" ? "Mode clair" : "Mode sombre"}
        className="absolute top-4 right-4 p-3 rounded-full bg-[var(--surface-color)] border border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-color)] transition-colors"
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="w-full max-w-sm bg-[var(--surface-color)] p-8 rounded-3xl border border-[var(--border-color)] shadow-sm">
        <div className="flex flex-col items-center gap-3 mb-8">
          <div className="w-14 h-14 bg-[var(--color-primary)] rounded-2xl flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
            <Mountain className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-color)]">PeakPacker</h1>
          <p className="text-[var(--text-muted)] text-sm text-center">
            {isSignUp ? "Créez votre compte randonneur" : "Connectez-vous pour retrouver votre sac"}
          </p>
        </div>

        {message && (
          <div
            role={message.type === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`p-3 rounded-xl mb-6 text-sm font-medium text-center ${
              message.type === "error"
                ? "bg-red-500/12 text-red-500 border border-red-500/25"
                : "bg-emerald-500/12 text-emerald-500 border border-emerald-500/25"
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleAuth} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="auth-email" className="text-sm font-semibold text-[var(--text-color)] px-1">
              Email
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ton@email.com"
              required
              className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-base sm:text-sm text-[var(--text-color)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-end justify-between px-1">
              <label
                htmlFor="auth-password"
                className="text-sm font-semibold text-[var(--text-color)]"
              >
                Mot de passe
              </label>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-xs font-medium text-[var(--color-primary)] hover:brightness-110 transition-all"
                >
                  Oublié ?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              className="w-full bg-[var(--bg-color)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-base sm:text-sm text-[var(--text-color)] outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full flex items-center justify-center gap-2 bg-[var(--color-primary)] text-white font-bold py-3 rounded-xl hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : isSignUp ? (
              "S'inscrire"
            ) : (
              "Se connecter"
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp);
            setMessage(null);
          }}
          className="w-full mt-6 text-sm text-[var(--text-muted)] hover:text-[var(--text-color)] transition-colors"
        >
          {isSignUp ? "Déjà un compte ? Connectez-vous" : "Pas encore de compte ? Inscrivez-vous"}
        </button>

        <div className="mt-6 pt-4 border-t border-[var(--border-color)] text-center">
          <button
            type="button"
            onClick={() => setIsLegalOpen(true)}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--color-primary)] transition-colors underline underline-offset-2"
          >
            Mentions légales &amp; Politique de confidentialité (RGPD)
          </button>
        </div>
      </div>

      <LegalModal isOpen={isLegalOpen} onClose={() => setIsLegalOpen(false)} />
    </div>
  );
}
