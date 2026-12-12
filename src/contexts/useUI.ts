import { createContext, useContext } from "react";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary";
  onConfirm: () => void | Promise<void>;
}

export interface ToastOptions {
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
}

export interface UIContextType {
  confirm: (options: ConfirmOptions) => void;
  toast: (options: ToastOptions) => void;
}

export const UIContext = createContext<UIContextType | undefined>(undefined);

export function useUI(): UIContextType {
  const context = useContext(UIContext);
  if (context === undefined) {
    throw new Error("useUI must be used within a UIProvider");
  }
  return context;
}
