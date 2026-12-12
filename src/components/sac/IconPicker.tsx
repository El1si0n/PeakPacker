import { useState } from "react";
import { BagIcon } from "../../lib/bagIcons";
import { BAG_ICON_NAMES } from "../../types";

interface IconPickerProps {
  currentIcon?: string | null;
  onChange: (iconName: string) => void;
}

export function IconPicker({ currentIcon, onChange }: IconPickerProps) {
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
