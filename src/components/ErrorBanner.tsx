"use client";

import { AlertCircle, RotateCcw, X, Keyboard } from "lucide-react";

interface ErrorBannerProps {
  title: string;
  message: string;
  audioPreviewUrl?: string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  onUseTextInstead?: () => void;
}

export function ErrorBanner({
  title,
  message,
  audioPreviewUrl,
  onRetry,
  onDismiss,
  onUseTextInstead,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-danger/30 bg-danger-soft p-5 text-foreground"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-danger"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>

          {audioPreviewUrl && (
            <div className="mt-3 rounded-2xl border border-border/70 bg-surface p-3">
              <p className="mb-1.5 text-xs font-medium text-muted">
                Your recording is safe — listen or try again:
              </p>
              <audio
                controls
                src={audioPreviewUrl}
                className="h-10 w-full"
                aria-label="Saved recording playback"
              />
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2.5">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Try again
              </button>
            )}
            {onUseTextInstead && (
              <button
                type="button"
                onClick={onUseTextInstead}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Keyboard className="h-4 w-4" aria-hidden="true" />
                Type instead
              </button>
            )}
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-medium text-muted transition-colors hover:bg-surface/60 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
