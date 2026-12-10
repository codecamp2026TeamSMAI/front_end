import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Optional heading rendered at the top of the card. */
  title?: ReactNode;
  /** Optional content aligned to the right of the title (e.g. a badge or button). */
  actions?: ReactNode;
}

export function Card({ title, actions, className = "", children, ...rest }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      {...rest}
    >
      {(title || actions) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          {title && <h2 className="text-lg font-semibold leading-tight">{title}</h2>}
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
