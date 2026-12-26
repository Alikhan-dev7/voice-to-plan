"use client";

import { useState } from "react";
import {
  Check,
  Calendar,
  Clock,
  Trash2,
  Copy,
  Bell,
  Lightbulb,
  MessageSquare,
  ListTodo,
  HelpCircle,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import {
  StoredWorkspace,
  SavedTask,
  SavedReminder,
  SavedDraft,
  Priority,
  formatDateDisplay,
  formatTimeDisplay,
} from "@/lib/schema";

interface SavedItemsViewProps {
  workspace: StoredWorkspace;
  onToggleTask: (id: string) => void;
  onAddTask: (title: string) => void;
  onUpdateTask: (id: string, patch: Partial<Pick<SavedTask, "title" | "due_date" | "time" | "priority">>) => void;
  onDeleteTask: (id: string) => void;
  onToggleReminder: (id: string) => void;
  onUpdateReminder: (id: string, patch: Partial<Pick<SavedReminder, "title" | "date" | "time">>) => void;
  onDeleteReminder: (id: string) => void;
  onUpdateIdea: (id: string, text: string) => void;
  onDeleteIdea: (id: string) => void;
  onUpdateDraft: (id: string, patch: Partial<Pick<SavedDraft, "recipient" | "message">>) => void;
  onDeleteDraft: (id: string) => void;
  onClearCompletedTasks: () => void;
  onDismissQuestions: () => void;
}

type TabKey = "tasks" | "reminders" | "ideas" | "drafts";

function priorityClasses(priority: Priority | null): string {
  if (priority === "high") {
    return "bg-danger-soft text-danger border-danger/25";
  }
  if (priority === "medium") {
    return "bg-accent-soft text-accent border-accent/25";
  }
  return "bg-surface-muted text-muted border-border";
}

export function SavedItemsView({
  workspace,
  onToggleTask,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleReminder,
  onUpdateReminder,
  onDeleteReminder,
  onUpdateIdea,
  onDeleteIdea,
  onUpdateDraft,
  onDeleteDraft,
  onClearCompletedTasks,
  onDismissQuestions,
}: SavedItemsViewProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("tasks");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quickTask, setQuickTask] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);

  const openTaskCount = workspace.tasks.filter((t) => !t.completed).length;
  const completedTaskCount = workspace.tasks.filter((t) => t.completed).length;
  const openReminderCount = workspace.reminders.filter((r) => !r.completed).length;

  const tabs: Array<{ key: TabKey; label: string; count: number; icon: React.ReactNode }> = [
    {
      key: "tasks",
      label: "Tasks",
      count: openTaskCount,
      icon: <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      key: "reminders",
      label: "Reminders",
      count: openReminderCount,
      icon: <Bell className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      key: "ideas",
      label: "Ideas",
      count: workspace.ideas.length,
      icon: <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      key: "drafts",
      label: "Drafts",
      count: workspace.drafts.length,
      icon: <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  const copyDraft = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  const handleQuickAddTask = () => {
    const trimmed = quickTask.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setQuickTask("");
  };

  return (
    <section
      aria-label="Your saved plan"
      className="rounded-3xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Saved plan sections"
        className="grid grid-cols-4 gap-1 rounded-2xl bg-surface-muted p-1"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.key)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isActive
                  ? "bg-surface text-foreground shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-1">
                {tab.icon}
                {tab.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-semibold leading-4 ${
                      isActive ? "bg-accent-soft text-accent" : "bg-border/70 text-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tasks panel */}
      {activeTab === "tasks" && (
        <div role="tabpanel" className="mt-4">
          {/* Quick inline add */}
          <div className="mb-3 flex gap-2">
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleQuickAddTask();
                }
              }}
              placeholder="Add a quick task..."
              aria-label="Quick add task"
              className="min-h-[44px] flex-1 rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted/75 focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={handleQuickAddTask}
              disabled={!quickTask.trim()}
              aria-label="Add task"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-accent-soft px-3.5 text-xs font-semibold text-accent transition-colors hover:brightness-95 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </div>

          {workspace.tasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No saved tasks yet. Record or type a note above to build your plan.
            </p>
          ) : (
            <>
              <ul className="space-y-2.5">
                {workspace.tasks.map((task) => {
                  const dateLabel = formatDateDisplay(task.due_date);
                  const timeLabel = formatTimeDisplay(task.time);
                  const isEditing = editingTaskId === task.id;

                  if (isEditing) {
                    return (
                      <li
                        key={task.id}
                        className="rounded-2xl border border-accent/50 bg-background p-3"
                      >
                        <input
                          type="text"
                          value={task.title}
                          aria-label="Edit task title"
                          onChange={(e) =>
                            onUpdateTask(task.id, { title: e.target.value })
                          }
                          className="min-h-[42px] w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground focus:border-accent focus:outline-none"
                        />
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          <input
                            type="date"
                            value={task.due_date ?? ""}
                            aria-label="Edit task due date"
                            onChange={(e) =>
                              onUpdateTask(task.id, {
                                due_date: e.target.value || null,
                              })
                            }
                            className="h-[40px] w-full rounded-xl border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
                          />
                          <input
                            type="time"
                            value={task.time ?? ""}
                            aria-label="Edit task time"
                            onChange={(e) =>
                              onUpdateTask(task.id, {
                                time: e.target.value || null,
                              })
                            }
                            className="h-[40px] w-full rounded-xl border border-border bg-surface px-2 text-xs text-foreground focus:border-accent focus:outline-none"
                          />
                          <select
                            value={task.priority ?? ""}
                            aria-label="Edit task priority"
                            onChange={(e) =>
                              onUpdateTask(task.id, {
                                priority: (e.target.value || null) as Priority | null,
                              })
                            }
                            className="h-[40px] w-full rounded-xl border border-border bg-surface px-2 py-0 text-xs leading-[40px] text-foreground focus:border-accent focus:outline-none"
                          >
                            <option value="">No priority</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>
                        <div className="mt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="flex min-h-[38px] items-center gap-1 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Done
                          </button>
                        </div>
                      </li>
                    );
                  }

                  return (
                    <li
                      key={task.id}
                      className={`flex items-start gap-3 rounded-2xl border p-3 transition-colors ${
                        task.completed
                          ? "border-border/60 bg-background/60"
                          : "border-border bg-background"
                      }`}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark "${task.title}" as ${task.completed ? "incomplete" : "complete"}`}
                        onClick={() => onToggleTask(task.id)}
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          task.completed
                            ? "border-accent bg-accent text-accent-fg"
                            : "border-border bg-surface hover:border-accent"
                        }`}
                      >
                        {task.completed && (
                          <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1 pt-0.5">
                        <p
                          className={`text-[15px] font-medium leading-snug ${
                            task.completed
                              ? "text-muted line-through"
                              : "text-foreground"
                          }`}
                        >
                          {task.title}
                        </p>
                        {(dateLabel || timeLabel || task.priority) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {dateLabel && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] text-muted">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                {dateLabel}
                              </span>
                            )}
                            {timeLabel && (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] text-muted">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {timeLabel}
                              </span>
                            )}
                            {task.priority && (
                              <span
                                className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-medium capitalize ${priorityClasses(
                                  task.priority
                                )}`}
                              >
                                {task.priority}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center">
                        <button
                          type="button"
                          onClick={() => setEditingTaskId(task.id)}
                          aria-label={`Edit task "${task.title}"`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete task "${task.title}"`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {completedTaskCount > 0 && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={onClearCompletedTasks}
                    className="min-h-[36px] rounded-xl px-3 text-xs font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Clear {completedTaskCount} completed
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Reminders panel */}
      {activeTab === "reminders" && (
        <div role="tabpanel" className="mt-4">
          {workspace.reminders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No saved reminders yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {workspace.reminders.map((rem) => {
                const dateLabel = formatDateDisplay(rem.date);
                const timeLabel = formatTimeDisplay(rem.time);
                const isEditing = editingReminderId === rem.id;

                if (isEditing) {
                  return (
                    <li
                      key={rem.id}
                      className="rounded-2xl border border-accent/50 bg-background p-3"
                    >
                      <input
                        type="text"
                        value={rem.title}
                        aria-label="Edit reminder title"
                        onChange={(e) =>
                          onUpdateReminder(rem.id, { title: e.target.value })
                        }
                        className="min-h-[42px] w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground focus:border-accent focus:outline-none"
                      />
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={rem.date ?? ""}
                          aria-label="Edit reminder date"
                          onChange={(e) =>
                            onUpdateReminder(rem.id, {
                              date: e.target.value || null,
                            })
                          }
                          className="h-[40px] w-full rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                        />
                        <input
                          type="time"
                          value={rem.time ?? ""}
                          aria-label="Edit reminder time"
                          onChange={(e) =>
                            onUpdateReminder(rem.id, {
                              time: e.target.value || null,
                            })
                          }
                          className="h-[40px] w-full rounded-xl border border-border bg-surface px-2.5 text-xs text-foreground focus:border-accent focus:outline-none"
                        />
                      </div>
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingReminderId(null)}
                          className="flex min-h-[38px] items-center gap-1 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={rem.id}
                    className={`flex items-start gap-3 rounded-2xl border p-3 transition-colors ${
                      rem.completed
                        ? "border-border/60 bg-background/60"
                        : "border-border bg-background"
                    }`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rem.completed}
                      aria-label={`Mark reminder "${rem.title}" as ${rem.completed ? "incomplete" : "done"}`}
                      onClick={() => onToggleReminder(rem.id)}
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        rem.completed
                          ? "border-accent bg-accent text-accent-fg"
                          : "border-border bg-surface hover:border-accent"
                      }`}
                    >
                      {rem.completed && (
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p
                        className={`text-[15px] font-medium ${
                          rem.completed ? "text-muted line-through" : "text-foreground"
                        }`}
                      >
                        {rem.title}
                      </p>
                      {(dateLabel || timeLabel) && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {dateLabel && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] text-muted">
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {dateLabel}
                            </span>
                          )}
                          {timeLabel && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] text-muted">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {timeLabel}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => setEditingReminderId(rem.id)}
                        aria-label={`Edit reminder "${rem.title}"`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReminder(rem.id)}
                        aria-label={`Delete reminder "${rem.title}"`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Ideas panel */}
      {activeTab === "ideas" && (
        <div role="tabpanel" className="mt-4">
          {workspace.ideas.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No saved ideas yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {workspace.ideas.map((idea) => {
                const isEditing = editingIdeaId === idea.id;
                if (isEditing) {
                  return (
                    <li
                      key={idea.id}
                      className="rounded-2xl border border-accent/50 bg-background p-3"
                    >
                      <textarea
                        rows={2}
                        value={idea.text}
                        aria-label="Edit idea"
                        onChange={(e) => onUpdateIdea(idea.id, e.target.value)}
                        className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                      />
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingIdeaId(null)}
                          className="flex min-h-[38px] items-center gap-1 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </button>
                      </div>
                    </li>
                  );
                }
                return (
                  <li
                    key={idea.id}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-background p-3.5"
                  >
                    <Lightbulb
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <p className="flex-1 text-sm leading-relaxed text-foreground">
                      {idea.text}
                    </p>
                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => setEditingIdeaId(idea.id)}
                        aria-label="Edit idea"
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteIdea(idea.id)}
                        aria-label="Delete idea"
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Drafts panel */}
      {activeTab === "drafts" && (
        <div role="tabpanel" className="mt-4">
          {workspace.drafts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No message drafts yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {workspace.drafts.map((draft) => {
                const isEditing = editingDraftId === draft.id;
                if (isEditing) {
                  return (
                    <li
                      key={draft.id}
                      className="rounded-2xl border border-accent/50 bg-background p-3"
                    >
                      <input
                        type="text"
                        value={draft.recipient}
                        aria-label="Edit recipient"
                        onChange={(e) =>
                          onUpdateDraft(draft.id, { recipient: e.target.value })
                        }
                        className="min-h-[40px] w-full rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground focus:border-accent focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={draft.message}
                        aria-label="Edit message draft"
                        onChange={(e) =>
                          onUpdateDraft(draft.id, { message: e.target.value })
                        }
                        className="mt-2 w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-accent focus:outline-none"
                      />
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingDraftId(null)}
                          className="flex min-h-[38px] items-center gap-1 rounded-xl bg-accent px-3.5 text-xs font-semibold text-accent-fg hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Done
                        </button>
                      </div>
                    </li>
                  );
                }
                return (
                  <li
                    key={draft.id}
                    className="rounded-2xl border border-border bg-background p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        To: {draft.recipient}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyDraft(draft.id, draft.message)}
                          aria-label={`Copy message for ${draft.recipient}`}
                          className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                          onClick={() => setEditingDraftId(draft.id)}
                          aria-label={`Edit draft for ${draft.recipient}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDraft(draft.id)}
                          aria-label={`Delete draft for ${draft.recipient}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-danger-soft hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {draft.message}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Open questions reminder from last saved plan */}
      {workspace.lastQuestions.length > 0 && (
        <div
          className="mt-4 rounded-2xl border p-3.5 text-xs"
          style={{
            backgroundColor: "var(--warn-bg)",
            borderColor: "var(--warn-border)",
            color: "var(--warn-fg)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-semibold">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Unanswered questions from last plan
            </p>
            <button
              type="button"
              onClick={onDismissQuestions}
              aria-label="Dismiss unanswered questions"
              className="flex h-7 w-7 items-center justify-center rounded-lg opacity-75 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-1.5 space-y-1">
            {workspace.lastQuestions.map((q, i) => (
              <li key={i}>• {q}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
