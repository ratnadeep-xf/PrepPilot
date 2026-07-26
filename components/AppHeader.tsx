"use client";

import LogoutButton from "@/components/LogoutButton";

type AppHeaderProps = {
  showHistoryToggle?: boolean;
  historyActive?: boolean;
  onToggleHistory?: () => void;
  showBackToMenu?: boolean;
  onBackToMenu?: () => void;
};

/**
 * Persistent app chrome: brand + History / Back + Log Out.
 * Layout-only — does not change auth or session logic.
 */
export default function AppHeader({
  showHistoryToggle = false,
  historyActive = false,
  onToggleHistory,
  showBackToMenu = false,
  onBackToMenu,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {showBackToMenu && onBackToMenu ? (
            <button
              type="button"
              onClick={onBackToMenu}
              className="app-btn-ghost shrink-0"
              aria-label="Back to topic menu"
            >
              ← Topics
            </button>
          ) : null}
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
              Prep<span className="text-primary">Pilot</span>
            </p>
            <p className="hidden text-xs text-muted sm:block">
              AI Study & Interview Coach
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showHistoryToggle && onToggleHistory ? (
            <button
              type="button"
              onClick={onToggleHistory}
              className={`app-btn-ghost ${
                historyActive
                  ? "border-primary bg-primary-soft text-primary"
                  : ""
              }`}
            >
              {historyActive ? "Practice" : "History"}
            </button>
          ) : null}
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
