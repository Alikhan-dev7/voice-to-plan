"use client";

import { useState } from "react";
import {
  Check,
  Plus,
  Trash2,
  Copy,
  HelpCircle,
  Bell,
  Lightbulb,
  MessageSquare,
  ListTodo,
  FileText,
  ArrowLeft,
  Save,
} from "lucide-react";
import { EditablePlan, Priority, createId } from "@/lib/schema";

interface PlanReviewProps {
  plan: EditablePlan;
  onChange: (next: EditablePlan) => void;
  onSave: () => void;
  onDiscard: () => void;
  isSample?: boolean;
}

const PRIORITY_OPTIONS: Array<{ value: "" | Priority; label: string }> = [
  { value: "", label: "No priority" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export function PlanReview({
  plan,
  onChange,
  onSave,
  onDiscard,
  isSample = false,
}: PlanReviewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newIdea, setNewIdea] = useState("");
  const [transcriptExpanded, setTranscriptExpanded] = useState(true);

  const totalItems =
    plan.tasks.length +
    plan.reminders.length +
    plan.ideas.length +
    plan.message_drafts.length;

  const copyDraft = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API may fail in insecure contexts; ignore gracefully
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Top header row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onDiscard}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <div className="flex items-center gap-2">
          {isSample && (
            <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
              Sample preview
            </span>
          )}
          <span className="text-xs font-medium text-muted">
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </span>
        </div>
      </div>

      {/* Transcript card */}
      <section
        aria-label="Transcript"
        className="rounded-3xl border border-border bg-surface p-5 shadow-sm"
      >
        <button
          type="button"
          onClick={() => setTranscriptExpanded((v) => !v)}
          aria-expanded={transcriptExpanded}
          className="flex w-full items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
            Transcript
          </span>
          <span className="text-xs font-medium text-muted">
            {transcriptExpanded ? "Hide" : "Show"}
          </span>
        </button>
        {transcriptExpanded && (
          <p className="mt-3 whitespace-pre-wrap text-[14px] leading-relaxed text-muted">
            {plan.transcript || "No transcript captured."}
          </p>
        )}
      </section>

      {/* Clarifying questions */}
      {plan.questions.length > 0 && (
        <section
          aria-label="Questions to clarify"
          className="rounded-3xl border p-5"
          style={{
            backgroundColor: "var(--warn-bg)",
            borderColor: "var(--warn-border)",
            color: "var(--warn-fg)",
          }}
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Things that were unclear ({plan.questions.length})
          </h2>
          <ul className="mt-2.5 space-y-2 text-sm leading-relaxed">
            {plan.questions.map((q, idx) => (
              <li key={idx} className="flex items-start justify-between gap-3">
                <span className="flex-1">• {q}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...plan,
                      questions: plan.questions.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label={`Dismiss question: ${q}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Tasks */}
      <section
        aria-label="Tasks"
        className="rounded-3xl border border-border bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ListTodo className="h-4 w-4 text-accent" aria-hidden="true" />
            Tasks ({plan.tasks.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...plan,
                tasks: [
                  ...plan.tasks,
                  {
                    id: createId(),
                    title: "",
                    due_date: null,
                    time: null,
                    priority: null,
                  },
                ],
              })
            }
            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-accent-soft px-3 text-xs font-semibold text-accent transition-colors hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add task
          </button>
        </div>

        {plan.tasks.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No tasks extracted yet.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {plan.tasks.map((task) => (
              <div
                key={task.id}
                className="rounded-2xl border border-border bg-background p-3.5"
              >
                <div className="flex items-start gap-2">
                  <input
                    type="text"
                    value={task.title}
                    placeholder="Task title"
                    aria-label="Task title"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        tasks: plan.tasks.map((t) =>
                          t.id === task.id ? { ...t, title: e.target.value } : t
                        ),
                      })
                    }
                    className="min-h-[44px] flex-1 rounded-xl border border-transparent bg-transparent px-2 text-[15px] font-medium text-foreground placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...plan,
                        tasks: plan.tasks.filter((t) => t.id !== task.id),
                      })
                    }
                    aria-label={`Delete task ${task.title || "untitled"}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    type="date"
                    value={task.due_date ?? ""}
                    aria-label="Task due date"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        tasks: plan.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, due_date: e.target.value || null }
                            : t
                        ),
                      })
                    }
                    className="min-h-[40px] w-full rounded-xl border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
                  />
                  <input
                    type="time"
                    value={task.time ?? ""}
                    aria-label="Task time"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        tasks: plan.tasks.map((t) =>
                          t.id === task.id
                            ? { ...t, time: e.target.value || null }
                            : t
                        ),
                      })
                    }
                    className="min-h-[40px] w-full rounded-xl border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
                  />
                  <select
                    value={task.priority ?? ""}
                    aria-label="Task priority"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        tasks: plan.tasks.map((t) =>
                          t.id === task.id
                            ? {
                                ...t,
                                priority: (e.target.value || null) as Priority | null,
                              }
                            : t
                        ),
                      })
                    }
                    className="h-[40px] w-full rounded-xl border border-border bg-surface px-2 py-0 text-xs leading-[40px] text-foreground focus:border-accent focus:outline-none"
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reminders */}
      <section
        aria-label="Reminders"
        className="rounded-3xl border border-border bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
            Reminders ({plan.reminders.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...plan,
                reminders: [
                  ...plan.reminders,
                  { id: createId(), title: "", date: null, time: null },
                ],
              })
            }
            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-accent-soft px-3 text-xs font-semibold text-accent transition-colors hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add reminder
          </button>
        </div>

        {plan.reminders.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No reminders extracted.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {plan.reminders.map((rem) => (
              <div
                key={rem.id}
                className="rounded-2xl border border-border bg-background p-3.5"
              >
                <div className="flex items-start gap-2">
                  <input
                    type="text"
                    value={rem.title}
                    placeholder="Reminder title"
                    aria-label="Reminder title"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        reminders: plan.reminders.map((r) =>
                          r.id === rem.id ? { ...r, title: e.target.value } : r
                        ),
                      })
                    }
                    className="min-h-[44px] flex-1 rounded-xl border border-transparent bg-transparent px-2 text-[15px] font-medium text-foreground placeholder:text-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...plan,
                        reminders: plan.reminders.filter((r) => r.id !== rem.id),
                      })
                    }
                    aria-label={`Delete reminder ${rem.title || "untitled"}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={rem.date ?? ""}
                    aria-label="Reminder date"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        reminders: plan.reminders.map((r) =>
                          r.id === rem.id
                            ? { ...r, date: e.target.value || null }
                            : r
                        ),
                      })
                    }
                    className="min-h-[40px] w-full rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                  />
                  <input
                    type="time"
                    value={rem.time ?? ""}
                    aria-label="Reminder time"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        reminders: plan.reminders.map((r) =>
                          r.id === rem.id
                            ? { ...r, time: e.target.value || null }
                            : r
                        ),
                      })
                    }
                    className="min-h-[40px] w-full rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ideas */}
      <section
        aria-label="Ideas"
        className="rounded-3xl border border-border bg-surface p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Lightbulb className="h-4 w-4 text-accent" aria-hidden="true" />
          Ideas ({plan.ideas.length})
        </h2>

        <div className="mt-3 space-y-2">
          {plan.ideas.map((idea) => (
            <div
              key={idea.id}
              className="flex items-start gap-2 rounded-2xl border border-border bg-background p-2.5"
            >
              <textarea
                rows={2}
                value={idea.text}
                aria-label="Idea text"
                onChange={(e) =>
                  onChange({
                    ...plan,
                    ideas: plan.ideas.map((i) =>
                      i.id === idea.id ? { ...i, text: e.target.value } : i
                    ),
                  })
                }
                className="min-h-[48px] flex-1 resize-none rounded-xl border border-transparent bg-transparent px-2 py-1.5 text-sm leading-relaxed text-foreground focus:border-accent focus:bg-surface focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...plan,
                    ideas: plan.ideas.filter((i) => i.id !== idea.id),
                  })
                }
                aria-label="Delete idea"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newIdea}
            onChange={(e) => setNewIdea(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newIdea.trim()) {
                e.preventDefault();
                onChange({
                  ...plan,
                  ideas: [...plan.ideas, { id: createId(), text: newIdea.trim() }],
                });
                setNewIdea("");
              }
            }}
            placeholder="Add another idea..."
            aria-label="Add new idea"
            className="min-h-[44px] flex-1 rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
          <button
            type="button"
            disabled={!newIdea.trim()}
            onClick={() => {
              if (!newIdea.trim()) return;
              onChange({
                ...plan,
                ideas: [...plan.ideas, { id: createId(), text: newIdea.trim() }],
              });
              setNewIdea("");
            }}
            className="flex min-h-[44px] items-center justify-center rounded-xl bg-accent-soft px-3.5 text-xs font-semibold text-accent disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Add
          </button>
        </div>
      </section>

      {/* Message Drafts */}
      <section
        aria-label="Message drafts"
        className="rounded-3xl border border-border bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <MessageSquare className="h-4 w-4 text-accent" aria-hidden="true" />
            Message drafts ({plan.message_drafts.length})
          </h2>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...plan,
                message_drafts: [
                  ...plan.message_drafts,
                  { id: createId(), recipient: "", message: "" },
                ],
              })
            }
            className="flex min-h-[40px] items-center gap-1 rounded-xl bg-accent-soft px-3 text-xs font-semibold text-accent transition-colors hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add draft
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">
          Drafts are never sent automatically — review and copy when ready.
        </p>

        {plan.message_drafts.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No message drafts created.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {plan.message_drafts.map((draft) => (
              <div
                key={draft.id}
                className="rounded-2xl border border-border bg-background p-3.5"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draft.recipient}
                    placeholder="Recipient"
                    aria-label="Draft recipient"
                    onChange={(e) =>
                      onChange({
                        ...plan,
                        message_drafts: plan.message_drafts.map((d) =>
                          d.id === draft.id ? { ...d, recipient: e.target.value } : d
                        ),
                      })
                    }
                    className="min-h-[40px] flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground focus:border-accent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => copyDraft(draft.id, draft.message)}
                    aria-label={`Copy message for ${draft.recipient || "recipient"}`}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {copiedId === draft.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...plan,
                        message_drafts: plan.message_drafts.filter(
                          (d) => d.id !== draft.id
                        ),
                      })
                    }
                    aria-label={`Delete draft for ${draft.recipient || "recipient"}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={draft.message}
                  placeholder="Write your message..."
                  aria-label="Draft message body"
                  onChange={(e) =>
                    onChange({
                      ...plan,
                      message_drafts: plan.message_drafts.map((d) =>
                        d.id === draft.id ? { ...d, message: e.target.value } : d
                      ),
                    })
                  }
                  className="mt-2 w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm leading-relaxed text-foreground focus:border-accent focus:outline-none"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Save / Discard Bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border/80 bg-background/90 px-4 pt-3 backdrop-blur-md"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-lg gap-3">
          <button
            type="button"
            onClick={onDiscard}
            className="flex min-h-[50px] items-center justify-center rounded-2xl border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onSave}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-accent px-5 text-sm font-semibold text-accent-fg shadow-sm transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save plan
          </button>
        </div>
      </div>
    </div>
  );
}
