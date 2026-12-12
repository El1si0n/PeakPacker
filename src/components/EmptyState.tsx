import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center flex-grow py-20 text-[var(--text-muted)] text-center px-4">
      {isValidElement<{ size?: number; className?: string }>(icon) ? (
        cloneElement(icon as ReactElement<{ size?: number; className?: string }>, {
          size: 48,
          className: "mb-6 opacity-20",
        })
      ) : (
        <div className="mb-6 opacity-20 transform scale-150">{icon}</div>
      )}
      <h3 className="text-xl font-semibold mb-2 text-[var(--text-color)]">{title}</h3>
      <p className="max-w-sm mx-auto text-sm leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
