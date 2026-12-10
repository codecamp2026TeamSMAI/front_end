import { Button } from "./Button";

export interface EmptyStateProps {
  text: string;
  /** Optional call-to-action button. */
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({ text, action, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-10 text-center ${className}`}
    >
      <p className="text-sm text-muted">{text}</p>
      {action && (
        <Button variant="secondary" size="sm" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
