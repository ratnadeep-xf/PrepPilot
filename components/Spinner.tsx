"use client";

type SpinnerProps = {
  className?: string;
  label?: string;
};

/** Small inline spinner for loading buttons / states. */
export default function Spinner({ className = "h-4 w-4", label }: SpinnerProps) {
  return (
    <span className="inline-flex items-center gap-2" role="status">
      <span
        className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
        aria-hidden
      />
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
