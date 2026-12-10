import { Button } from "./Button";

export interface ErrorBoxProps {
  /** Polish, user-facing message. Never pass a stack trace. */
  message: string;
  title?: string;
  /** When given, a "Spróbuj ponownie" button is shown. */
  onRetry?: () => void;
  className?: string;
}

export function ErrorBox({
  message,
  title = "Wystąpił błąd",
  onRetry,
  className = "",
}: ErrorBoxProps) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900 ${className}`}
    >
      <p className="font-semibold">
        <span aria-hidden="true">⚠️ </span>
        {title}
      </p>
      <p className="mt-1 text-sm">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-3" onClick={onRetry}>
          Spróbuj ponownie
        </Button>
      )}
    </div>
  );
}
