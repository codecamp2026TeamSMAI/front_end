type SpinnerSize = "sm" | "md" | "lg";

export interface SpinnerProps {
  size?: SpinnerSize;
  /** Accessible label, read by screen readers. */
  label?: string;
  className?: string;
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: "h-4 w-4 border-2",
  md: "h-6 w-6 border-2",
  lg: "h-10 w-10 border-[3px]",
};

export function Spinner({ size = "md", label = "Ładowanie…", className = "" }: SpinnerProps) {
  return (
    <span role="status" className={`inline-flex items-center ${className}`}>
      <span
        aria-hidden="true"
        className={`${sizeClasses[size]} animate-spin rounded-full border-current border-r-transparent`}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** Full-width centered spinner for page/section loading states. */
export function PageSpinner({ label = "Ładowanie…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-forest">
      <Spinner size="lg" label={label} />
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
