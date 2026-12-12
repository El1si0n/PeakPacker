import { useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { Modal } from "../components/Modal";
import { UIContext, type ConfirmOptions, type ToastOptions } from "./useUI";

type ToastMessage = ToastOptions & { id: number };

export function UIProvider({ children }: { children: ReactNode }) {
  const [confirmModal, setConfirmModal] = useState<ConfirmOptions | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextToastIdRef = useRef(1);

  const confirm = (options: ConfirmOptions) => {
    setConfirmModal(options);
  };

  const toast = (options: ToastOptions) => {
    const id = nextToastIdRef.current++;
    setToasts((prev) => [...prev, { ...options, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, options.duration ?? 3500);
  };

  const handleConfirm = async () => {
    if (!confirmModal || isConfirming) return;
    try {
      setIsConfirming(true);
      await confirmModal.onConfirm();
      setConfirmModal(null);
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCancel = () => {
    if (isConfirming) return;
    setConfirmModal(null);
  };

  const isDanger = (confirmModal?.variant ?? "danger") === "danger";

  return (
    <UIContext.Provider value={{ confirm, toast }}>
      {children}

      {/* MODALE DE CONFIRMATION NATIVE <dialog> */}
      <Modal
        isOpen={Boolean(confirmModal)}
        onClose={handleCancel}
        labelledBy="pp-confirm-title"
        maxWidthClass="max-w-sm px-4"
        panelClassName="rounded-3xl"
      >
        {confirmModal && (
          <>
            <div className="p-6 md:p-7 flex flex-col gap-3 text-center">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-1 ${
                  isDanger
                    ? "bg-red-500/10 text-red-500"
                    : "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                }`}
              >
                <AlertCircle size={28} />
              </div>
              <h3 id="pp-confirm-title" className="text-xl font-bold text-[var(--text-color)]">
                {confirmModal.title}
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">{confirmModal.message}</p>
            </div>
            <div className="flex border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isConfirming}
                className="flex-1 p-4 font-semibold text-sm text-[var(--text-muted)] hover:bg-[var(--bg-color)] transition-colors border-r border-[var(--border-color)] disabled:opacity-50"
              >
                {confirmModal.cancelText || "Annuler"}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isConfirming}
                className={`flex-1 p-4 font-bold text-sm hover:bg-[var(--bg-color)] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${
                  isDanger ? "text-red-500" : "text-[var(--color-primary)]"
                }`}
              >
                {isConfirming && <Loader2 size={16} className="animate-spin" />}
                {confirmModal.confirmText || "Confirmer"}
              </button>
            </div>
          </>
        )}
      </Modal>

      {/* TOASTS ACCESSIBLES */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-2 pointer-events-none px-4 w-full"
      >
        {toasts.map((t) => {
          const isError = t.type === "error";
          return (
            <div
              key={t.id}
              role={isError ? "alert" : "status"}
              className={`pp-toast flex items-start gap-3 px-4 py-3.5 rounded-2xl shadow-2xl shadow-black/25 border pointer-events-auto max-w-sm w-full mx-auto ${
                isError
                  ? "bg-red-600/95 backdrop-blur-xl border-red-500/50 text-white"
                  : "bg-[#18181b]/95 backdrop-blur-xl border-white/10 text-white"
              }`}
            >
              {isError ? (
                <AlertCircle className="text-white shrink-0 mt-0.5" size={19} />
              ) : (
                <CheckCircle2 className="text-[var(--color-primary)] shrink-0 mt-0.5" size={19} />
              )}
              <div className="flex flex-col flex-grow">
                <span className="font-semibold text-sm whitespace-pre-wrap leading-snug">{t.message}</span>
              </div>
              <button
                type="button"
                aria-label="Fermer la notification"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="ml-auto shrink-0 opacity-60 hover:opacity-100 transition-opacity mt-0.5 p-0.5"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </UIContext.Provider>
  );
}
