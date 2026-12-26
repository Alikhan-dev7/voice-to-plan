"use client";

import { Loader2, X } from "lucide-react";

interface ProcessingViewProps {
  source: "audio" | "text";
  statusMessage?: string;
  onCancel?: () => void;
}

export function ProcessingView({
  source,
  statusMessage,
  onCancel,
}: ProcessingViewProps) {
  return (
    <section
      aria-live="polite"
      aria-busy="true"
      className="flex flex-col items-center rounded-3xl border border-border bg-surface px-6 py-12 text-center shadow-sm"
    >
      <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-accent-soft text-accent">
        <span
          aria-hidden="true"
          className="record-pulse absolute inset-0 rounded-full bg-accent/20"
        />
        <Loader2 className="relative h-9 w-9 animate-spin" aria-hidden="true" />
      </div>

      <h2 className="mt-6 text-lg font-semibold tracking-tight text-foreground">
        {source === "audio" ? "Listening and organizing..." : "Organizing your note..."}
      </h2>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        {statusMessage ??
          (source === "audio"
            ? "Sending your recording securely to build a clear, editable plan."
            : "Extracting tasks, reminders, ideas, drafts, and open questions.")}
      </p>

      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className="mt-8 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </button>
      )}
    </section>
  );
}
