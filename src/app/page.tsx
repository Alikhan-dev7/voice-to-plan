"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { RecordHero } from "@/components/RecordHero";
import { TypeInsteadBox } from "@/components/TypeInsteadBox";
import { ProcessingView } from "@/components/ProcessingView";
import { PlanReview } from "@/components/PlanReview";
import { SavedItemsView } from "@/components/SavedItemsView";
import { ErrorBanner } from "@/components/ErrorBanner";
import { useRecorder, RecordedClip, RecorderError } from "@/hooks/useRecorder";
import { getAudioFileExtension } from "@/lib/audio";
import {
  AIPlanSchema,
  EditablePlan,
  StoredWorkspace,
  aiPlanToEditable,
  createId,
  getUserTimeContext,
} from "@/lib/schema";
import {
  createEmptyWorkspace,
  loadWorkspace,
  saveWorkspace,
} from "@/lib/storage";
import { getSampleEditablePlan } from "@/lib/sampleData";

type AppScreen = "home" | "processing" | "review";

interface AppError {
  title: string;
  message: string;
  retryMode?: "text" | "audio";
  showTypeInstead?: boolean;
}

const API_ERROR_TITLES: Record<string, string> = {
  MISSING_API_KEY: "API key not configured",
  INVALID_API_KEY: "Invalid API key",
  RATE_LIMITED: "Rate limit reached",
  INVALID_AI_OUTPUT: "Unexpected AI response",
  EMPTY_CONTENT: "No speech or text detected",
  AUDIO_TOO_LARGE: "Recording too large",
  UNSUPPORTED_AUDIO: "Unsupported audio format",
};

export default function HomePage() {
  const [screen, setScreen] = useState<AppScreen>("home");
  const [processingSource, setProcessingSource] = useState<"audio" | "text">("audio");
  const [typedNote, setTypedNote] = useState("");
  const [typeBoxOpen, setTypeBoxOpen] = useState(false);
  const [draftPlan, setDraftPlan] = useState<EditablePlan | null>(null);
  const [isSampleReview, setIsSampleReview] = useState(false);
  const [workspace, setWorkspace] = useState<StoredWorkspace>(createEmptyWorkspace);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingClip, setPendingClip] = useState<RecordedClip | null>(null);

  const processingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingClipRef = useRef<RecordedClip | null>(null);

  // Hydrate saved workspace from localStorage once on client mount
  useEffect(() => {
    setWorkspace(loadWorkspace());
    setHydrated(true);
  }, []);

  // Persist workspace to localStorage whenever it changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveWorkspace(workspace);
  }, [workspace, hydrated]);

  useEffect(() => {
    pendingClipRef.current = pendingClip;
  }, [pendingClip]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const clearPendingClip = useCallback(() => {
    setPendingClip((prev) => {
      if (prev?.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
  }, []);

  const clearTimers = () => {
    if (processingTimerRef.current) {
      clearTimeout(processingTimerRef.current);
      processingTimerRef.current = null;
    }
  };

  const cancelInFlightRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      cancelInFlightRequest();
      if (pendingClipRef.current?.previewUrl) {
        URL.revokeObjectURL(pendingClipRef.current.previewUrl);
      }
    };
  }, []);

  const focusTypeInstead = useCallback(() => {
    setTypeBoxOpen(true);
    setTimeout(() => textInputRef.current?.focus(), 60);
  }, []);

  const resetTimerRef = useRef<() => void>(() => {});

  const uploadAudioClip = useCallback(
    async (clip: RecordedClip) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        resetTimerRef.current();
        setError({
          title: "No internet connection",
          message:
            "You appear to be offline. Your recording is safe below — reconnect and tap Try again.",
          retryMode: "audio",
        });
        setScreen("home");
        return;
      }

      setError(null);
      setProcessingSource("audio");
      setScreen("processing");
      cancelInFlightRequest();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const formData = new FormData();
        const ext = getAudioFileExtension(clip.mimeType);
        formData.append("audio", clip.blob, `voice-note.${ext}`);
        formData.append("context", JSON.stringify(getUserTimeContext()));
        formData.append("durationSeconds", String(clip.durationSeconds));

        const response = await fetch("/api/plan", {
          method: "POST",
          signal: controller.signal,
          body: formData,
        });

        const payload = await response.json().catch(() => null);

        if (!response.ok) {
          const apiCode = payload?.error?.code as string | undefined;
          const apiMessage =
            (payload?.error?.message as string | undefined) ||
            "Could not turn your recording into a plan. Please try again.";

          resetTimerRef.current();
          setError({
            title: (apiCode && API_ERROR_TITLES[apiCode]) || "Audio planning failed",
            message: apiMessage,
            retryMode: "audio",
          });
          setScreen("home");
          return;
        }

        const validated = AIPlanSchema.safeParse(payload?.plan);
        if (!validated.success) {
          resetTimerRef.current();
          setError({
            title: "Unexpected AI response",
            message:
              "The plan returned by the server didn't match the expected format. Your recording is safe below — please try again.",
            retryMode: "audio",
          });
          setScreen("home");
          return;
        }

        clearPendingClip();
        resetTimerRef.current();
        setDraftPlan(aiPlanToEditable(validated.data));
        setIsSampleReview(false);
        setScreen("review");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          resetTimerRef.current();
          setError({
            title: "Processing cancelled",
            message:
              "Your recording is still saved below. Tap Try again whenever you're ready.",
            retryMode: "audio",
          });
          setScreen("home");
          return;
        }
        const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
        resetTimerRef.current();
        setError({
          title: offlineNow ? "No internet connection" : "Network error",
          message: offlineNow
            ? "You appear to be offline. Your recording is safe below — reconnect and tap Try again."
            : "Could not upload your recording. It's still safe below — please try again.",
          retryMode: "audio",
        });
        setScreen("home");
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    [clearPendingClip]
  );

  const handleRecordingComplete = useCallback(
    (clip: RecordedClip) => {
      setPendingClip((prev) => {
        if (prev?.previewUrl) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return clip;
      });
      void uploadAudioClip(clip);
    },
    [uploadAudioClip]
  );

  const handleRecorderError = useCallback((recErr: RecorderError) => {
    setError({
      title: recErr.title,
      message: recErr.message,
      showTypeInstead:
        recErr.code === "PERMISSION_DENIED" ||
        recErr.code === "UNSUPPORTED_BROWSER" ||
        recErr.code === "NO_MICROPHONE",
    });
  }, []);

  const recorder = useRecorder({
    onComplete: handleRecordingComplete,
    onError: handleRecorderError,
  });

  useEffect(() => {
    resetTimerRef.current = recorder.resetTimer;
  }, [recorder.resetTimer]);

  const openSampleReview = () => {
    setError(null);
    setProcessingSource("audio");
    setScreen("processing");
    if (processingTimerRef.current) clearTimeout(processingTimerRef.current);
    processingTimerRef.current = setTimeout(() => {
      setDraftPlan(getSampleEditablePlan());
      setIsSampleReview(true);
      setScreen("review");
    }, 600);
  };

  const submitTypedNote = async () => {
    const trimmed = typedNote.trim();
    if (!trimmed) {
      setTypeBoxOpen(true);
      setError({
        title: "Empty note",
        message: "Write a short note about your day before creating a plan.",
      });
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setTypeBoxOpen(true);
      setError({
        title: "No internet connection",
        message:
          "You appear to be offline. Your note is saved in the text box — reconnect and tap Try again.",
        retryMode: "text",
      });
      return;
    }

    setError(null);
    setProcessingSource("text");
    setScreen("processing");
    cancelInFlightRequest();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          text: trimmed,
          context: getUserTimeContext(),
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const apiCode = payload?.error?.code as string | undefined;
        const apiMessage =
          (payload?.error?.message as string | undefined) ||
          "Could not turn your note into a plan. Please try again.";

        setTypeBoxOpen(true);
        setError({
          title: (apiCode && API_ERROR_TITLES[apiCode]) || "Planning failed",
          message: apiMessage,
          retryMode: "text",
        });
        setScreen("home");
        return;
      }

      const validated = AIPlanSchema.safeParse(payload?.plan);
      if (!validated.success) {
        setTypeBoxOpen(true);
        setError({
          title: "Unexpected AI response",
          message:
            "The plan returned by the server didn't match the expected format. Your note is still here — please try again.",
          retryMode: "text",
        });
        setScreen("home");
        return;
      }

      setDraftPlan(aiPlanToEditable(validated.data));
      setIsSampleReview(false);
      setScreen("review");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const offlineNow = typeof navigator !== "undefined" && !navigator.onLine;
      setTypeBoxOpen(true);
      setError({
        title: offlineNow ? "No internet connection" : "Network error",
        message: offlineNow
          ? "You appear to be offline. Your note is still in the box — reconnect and tap Try again."
          : "Could not reach the planning server. Your note is still safe — please try again.",
        retryMode: "text",
      });
      setScreen("home");
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleSavePlan = () => {
    if (!draftPlan) return;
    const now = new Date().toISOString();
    const newTasks = draftPlan.tasks
      .filter((t) => t.title.trim())
      .map((t) => ({
        id: createId(),
        title: t.title.trim(),
        due_date: t.due_date,
        time: t.time,
        priority: t.priority,
        completed: false,
        createdAt: now,
      }));
    const newReminders = draftPlan.reminders
      .filter((r) => r.title.trim())
      .map((r) => ({
        id: createId(),
        title: r.title.trim(),
        date: r.date,
        time: r.time,
        completed: false,
        createdAt: now,
      }));
    const newIdeas = draftPlan.ideas
      .filter((i) => i.text.trim())
      .map((i) => ({
        id: createId(),
        text: i.text.trim(),
        createdAt: now,
      }));
    const newDrafts = draftPlan.message_drafts
      .filter((d) => d.recipient.trim() || d.message.trim())
      .map((d) => ({
        id: createId(),
        recipient: d.recipient.trim() || "Unknown",
        message: d.message.trim(),
        createdAt: now,
      }));

    setWorkspace((prev) => ({
      ...prev,
      tasks: [...newTasks, ...prev.tasks],
      reminders: [...newReminders, ...prev.reminders],
      ideas: [...newIdeas, ...prev.ideas],
      drafts: [...newDrafts, ...prev.drafts],
      lastQuestions: draftPlan.questions,
    }));

    setDraftPlan(null);
    setTypedNote("");
    recorder.resetTimer();
    clearPendingClip();
    setError(null);
    setScreen("home");
    showToast("Plan saved on this device");
  };

  const handleRetry = () => {
    if (error?.retryMode === "audio" && pendingClip) {
      void uploadAudioClip(pendingClip);
    } else if (error?.retryMode === "text") {
      void submitTypedNote();
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header
        showBackHint={screen !== "home"}
        onLogoClick={() => {
          if (screen === "processing") {
            clearTimers();
            cancelInFlightRequest();
            setScreen("home");
          } else if (screen === "review") {
            setScreen("home");
          }
        }}
      />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 px-4 py-5 pb-10">
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed left-1/2 top-20 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-accent/30 bg-surface px-4 py-2 text-xs font-medium text-foreground shadow-md"
          >
            <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden="true" />
            {toast}
          </div>
        )}

        {screen === "home" && (
          <>
            {error && (
              <ErrorBanner
                title={error.title}
                message={error.message}
                audioPreviewUrl={
                  error.retryMode === "audio" ? pendingClip?.previewUrl : null
                }
                onRetry={error.retryMode ? handleRetry : undefined}
                onUseTextInstead={
                  error.showTypeInstead ? focusTypeInstead : undefined
                }
                onDismiss={() => {
                  setError(null);
                  recorder.resetTimer();
                }}
              />
            )}

            <RecordHero
              isRecording={recorder.isRecording}
              elapsedSeconds={recorder.elapsedSeconds}
              audioLevel={recorder.audioLevel}
              unsupported={recorder.unsupported}
              onStart={() => {
                setError(null);
                void recorder.start();
              }}
              onStop={recorder.stop}
              onCancel={recorder.cancel}
            />

            <TypeInsteadBox
              value={typedNote}
              onChange={(val) => {
                setTypedNote(val);
                if (error?.title === "Empty note") setError(null);
              }}
              isOpen={typeBoxOpen}
              onToggleOpen={() => setTypeBoxOpen((v) => !v)}
              onSubmit={() => void submitTypedNote()}
              disabled={recorder.isRecording}
              inputRef={textInputRef}
            />

            {/* Quick sample preview trigger */}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={openSampleReview}
                disabled={recorder.isRecording}
                className="flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-xs font-medium text-accent transition-colors hover:bg-accent-soft disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Preview sample plan
              </button>
            </div>

            <SavedItemsView
              workspace={workspace}
              onToggleTask={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === id ? { ...t, completed: !t.completed } : t
                  ),
                }))
              }
              onAddTask={(title) => {
                setWorkspace((prev) => ({
                  ...prev,
                  tasks: [
                    {
                      id: createId(),
                      title,
                      due_date: null,
                      time: null,
                      priority: null,
                      completed: false,
                      createdAt: new Date().toISOString(),
                    },
                    ...prev.tasks,
                  ],
                }));
              }}
              onUpdateTask={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === id ? { ...t, ...patch } : t
                  ),
                }))
              }
              onDeleteTask={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => t.id !== id),
                }))
              }
              onToggleReminder={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  reminders: prev.reminders.map((r) =>
                    r.id === id ? { ...r, completed: !r.completed } : r
                  ),
                }))
              }
              onUpdateReminder={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  reminders: prev.reminders.map((r) =>
                    r.id === id ? { ...r, ...patch } : r
                  ),
                }))
              }
              onDeleteReminder={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  reminders: prev.reminders.filter((r) => r.id !== id),
                }))
              }
              onUpdateIdea={(id, text) =>
                setWorkspace((prev) => ({
                  ...prev,
                  ideas: prev.ideas.map((i) =>
                    i.id === id ? { ...i, text } : i
                  ),
                }))
              }
              onDeleteIdea={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  ideas: prev.ideas.filter((i) => i.id !== id),
                }))
              }
              onUpdateDraft={(id, patch) =>
                setWorkspace((prev) => ({
                  ...prev,
                  drafts: prev.drafts.map((d) =>
                    d.id === id ? { ...d, ...patch } : d
                  ),
                }))
              }
              onDeleteDraft={(id) =>
                setWorkspace((prev) => ({
                  ...prev,
                  drafts: prev.drafts.filter((d) => d.id !== id),
                }))
              }
              onClearCompletedTasks={() =>
                setWorkspace((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((t) => !t.completed),
                }))
              }
              onDismissQuestions={() =>
                setWorkspace((prev) => ({
                  ...prev,
                  lastQuestions: [],
                }))
              }
            />
          </>
        )}

        {screen === "processing" && (
          <ProcessingView
            source={processingSource}
            onCancel={() => {
              clearTimers();
              if (abortControllerRef.current) {
                cancelInFlightRequest();
              } else {
                setScreen("home");
              }
            }}
          />
        )}

        {screen === "review" && draftPlan && (
          <PlanReview
            plan={draftPlan}
            onChange={setDraftPlan}
            isSample={isSampleReview}
            onSave={handleSavePlan}
            onDiscard={() => {
              setDraftPlan(null);
              recorder.resetTimer();
              clearPendingClip();
              setScreen("home");
            }}
          />
        )}
      </main>
    </div>
  );
}
