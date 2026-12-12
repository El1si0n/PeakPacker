import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy?: string;
  maxWidthClass?: string;
  panelClassName?: string;
  children: ReactNode;
}

/**
 * Composant Modal moderne reposant sur l'élément HTML natif `<dialog>` :
 * - Empilement natif dans le Top Layer du navigateur (aucun conflit de z-index)
 * - Fermeture native à la touche Échap (`onCancel`) et au clic sur le backdrop
 * - Focus trap et inertie de l'arrière-plan gérés nativement par le navigateur
 */
export function Modal({
  isOpen,
  onClose,
  labelledBy,
  maxWidthClass = "max-w-2xl",
  panelClassName = "",
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      document.body.style.overflow = "hidden";
    } else if (dialog.open) {
      dialog.close();
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`pp-dialog m-auto p-0 bg-transparent border-0 outline-none w-full ${maxWidthClass} max-h-[100dvh] sm:max-h-[90vh] overflow-visible`}
    >
      <div
        className={`bg-[var(--surface-color)] text-[var(--text-color)] border border-[var(--border-color)] shadow-2xl overflow-hidden flex flex-col ${panelClassName}`}
      >
        {children}
      </div>
    </dialog>
  );
}
