"use client";

import { Mic, Square, X } from "lucide-react";

export const MAX_RECORDING_SECONDS = 180; // 3 minutes

interface RecordHeroProps {
  isRecording: boolean;
  elapsedSeconds: number;
  audioLevel?: number; // 0..1 optional visual ring scale
  unsupported?: boolean;
  onStart: () => void;
  onStop: () => void;
  onCancel: () => void;
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.min(totalSeconds, MAX_RECORDING_SECONDS));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function RecordHero({
  isRecording,
  elapsedSeconds,
  audioLevel = 0,
  unsupported = false,
  onStart,
  onStop,
  onCancel,
}: RecordHeroProps) {
  const remaining = Math.max(0, MAX_RECORDING_SECONDS - elapsedSeconds);
  const progress = Math.min(1, elapsedSeconds / MAX_RECORDING_SECONDS);
  const ringScale = 1 + Math.min(0.28, audioLevel * 0.35);

  return (
    <section
      aria-label="Voice recorder"
      className="flex flex-col items-center rounded-3xl border border-border bg-surface px-5 py-8 shadow-sm sm:py-10"
    >
      <div className="mb-6 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          {isRecording ? "Listening..." : "Talk through your day"}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {isRecording
            ? `Mix English and Urdu naturally · ${formatTimer(remaining)} left`
            : unsupported
              ? "Voice recording is unavailable in this browser. Type your note below."
              : "Up to 3 minutes. Turn messy thoughts into a clear plan."}
        </p>
      </div>

      {/* Record / Stop Hero Control */}
      <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
        {isRecording && (
          <>
            <span
              aria-hidden="true"
              className="record-pulse absolute inset-0 rounded-full bg-danger/20"
            />
            <span
              aria-hidden="true"
              className="absolute inset-2 rounded-full border-2 border-danger/35 transition-transform duration-100"
              style={{ transform: `scale(${ringScale})` }}
            />
          </>
        )}

        {!isRecording && (
          <span
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-accent/20"
          />
        )}

        <button
          type="button"
          onClick={isRecording ? onStop : onStart}
          disabled={unsupported && !isRecording}
          aria-label={isRecording ? "Stop recording and process note" : "Start recording voice note"}
          className={`relative z-10 flex h-32 w-32 flex-col items-center justify-center gap-1.5 rounded-full shadow-lg transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-4 focus-visible:ring-offset-surface sm:h-36 sm:w-36 ${
            isRecording
              ? "bg-danger text-white shadow-danger/25 hover:brightness-95 active:scale-95 focus-visible:ring-danger/50"
              : unsupported
                ? "cursor-not-allowed bg-surface-muted text-muted shadow-none"
                : "bg-accent text-accent-fg shadow-accent/25 hover:bg-accent-hover active:scale-95 focus-visible:ring-accent/40"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="h-9 w-9 fill-current" aria-hidden="true" />
              <span className="text-xs font-medium uppercase tracking-wider">Stop</span>
            </>
          ) : (
            <>
              <Mic className="h-10 w-10" aria-hidden="true" />
              <span className="text-xs font-medium uppercase tracking-wider">Record</span>
            </>
          )}
        </button>
      </div>

      {/* Live Timer & Progress */}
      <div className="mt-5 flex w-full max-w-[220px] flex-col items-center gap-2">
        <div
          aria-live="polite"
          aria-atomic="true"
          className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground"
        >
          {formatTimer(elapsedSeconds)}
          <span className="text-base font-normal text-muted"> / 03:00</span>
        </div>

        <div
          role="progressbar"
          aria-label="Recording time used"
          aria-valuemin={0}
          aria-valuemax={MAX_RECORDING_SECONDS}
          aria-valuenow={elapsedSeconds}
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isRecording ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      {/* Stop / Cancel controls while recording */}
      {isRecording && (
        <div className="mt-6 flex w-full max-w-xs gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Cancel
          </button>
          <button
            type="button"
            onClick={onStop}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            Make plan
          </button>
        </div>
      )}
    </section>
  );
}
