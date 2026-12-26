"use client";

import { Moon, Sun, AudioLines } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

interface HeaderProps {
  onLogoClick?: () => void;
  showBackHint?: boolean;
}

export function Header({ onLogoClick, showBackHint }: HeaderProps) {
  const { theme, toggleTheme, mounted } = useTheme();

  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-between px-4">
        <button
          type="button"
          onClick={onLogoClick}
          className="flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label={showBackHint ? "Voice-to-Plan, go back to home" : "Voice-to-Plan"}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <AudioLines className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-[15px] font-semibold leading-tight tracking-tight text-foreground">
              Voice-to-Plan
            </span>
            <span className="text-[11px] leading-tight text-muted">
              English &amp; Urdu friendly
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            mounted
              ? theme === "dark"
                ? "Switch to light mode"
                : "Switch to dark mode"
              : "Toggle color theme"
          }
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {mounted && theme === "dark" ? (
            <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
