"use client";

import { Keyboard, Sparkles, ChevronDown, ChevronUp } from "lucide-react";

interface TypeInsteadBoxProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  disabled?: boolean;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export function TypeInsteadBox({
  value,
  onChange,
  onSubmit,
  isOpen,
  onToggleOpen,
  disabled = false,
  inputRef,
}: TypeInsteadBoxProps) {
  const canSubmit = value.trim().length > 0 && !disabled;

  return (
    <section
      aria-label="Type your note instead"
      className="rounded-3xl border border-border bg-surface shadow-sm"
    >
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-controls="type-instead-panel"
        className="flex min-h-[56px] w-full items-center justify-between px-5 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-3xl"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-semibold text-foreground">
              Type instead
            </span>
            <span className="block text-xs text-muted">
              Same smart planner, no mic needed
            </span>
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="h-5 w-5 text-muted" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-5 w-5 text-muted" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div id="type-instead-panel" className="border-t border-border/70 px-5 pb-5 pt-4">
          <label htmlFor="note-text-input" className="sr-only">
            Write your messy note in English, Urdu, or both
          </label>
          <textarea
            ref={inputRef}
            id="note-text-input"
            rows={4}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) {
                e.preventDefault();
                onSubmit();
              }
            }}
            placeholder="e.g. Kal subah 9 baje assignment email karni hai, Ammi ko call karna shaam 6 baje, aur Bilal ko text draft kar do..."
            className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 text-[15px] leading-relaxed text-foreground placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-muted">
              {value.length > 0 ? `${value.length} chars` : "Ctrl+Enter to plan"}
            </span>
            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Turn into plan
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
