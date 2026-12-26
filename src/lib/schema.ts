import { z } from "zod";

export const PrioritySchema = z.enum(["low", "medium", "high"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const AITaskSchema = z.object({
  title: z.string().min(1).describe("Short, clear action item in English."),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .describe(
      "YYYY-MM-DD resolved from the user's current local date and time zone, or null if not stated or unclear."
    ),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .describe("HH:MM (24-hour) if explicitly stated, otherwise null."),
  priority: PrioritySchema.nullable().describe(
    "Only set if urgency is explicitly stated or strongly implied (e.g., urgent/zaroori); otherwise null."
  ),
});

export const AIReminderSchema = z.object({
  title: z.string().min(1).describe("Short, clear reminder in English."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .describe("YYYY-MM-DD if stated/resolvable, otherwise null."),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .describe("HH:MM (24-hour) if explicitly stated, otherwise null."),
});

export const AIMessageDraftSchema = z.object({
  recipient: z
    .string()
    .min(1)
    .describe("Exact recipient name or role mentioned by the user. Never invent."),
  message: z
    .string()
    .min(1)
    .describe("Ready-to-copy draft message. Never send automatically."),
});

export const AIPlanSchema = z.object({
  transcript: z
    .string()
    .describe(
      "Faithful transcript in the languages spoken (English, Urdu, or Roman Urdu mixed naturally)."
    ),
  tasks: z.array(AITaskSchema).describe("Concrete action items extracted from the note."),
  reminders: z
    .array(AIReminderSchema)
    .describe("Time/date-sensitive nudges or check-ins (e.g., call someone, take meds)."),
  ideas: z
    .array(z.string().min(1))
    .describe("Non-actionable ideas, thoughts, or brainstorms in clear English."),
  message_drafts: z
    .array(AIMessageDraftSchema)
    .describe("Messages the user asked to write or send to someone."),
  questions: z
    .array(z.string().min(1))
    .describe(
      "Short clarifying questions for missing dates, times, recipients, or ambiguous words like 'kal'."
    ),
});

export type AIPlan = z.infer<typeof AIPlanSchema>;

export interface SavedTask {
  id: string;
  title: string;
  due_date: string | null;
  time: string | null;
  priority: Priority | null;
  completed: boolean;
  createdAt: string;
}

export interface SavedReminder {
  id: string;
  title: string;
  date: string | null;
  time: string | null;
  completed: boolean;
  createdAt: string;
}

export interface SavedIdea {
  id: string;
  text: string;
  createdAt: string;
}

export interface SavedDraft {
  id: string;
  recipient: string;
  message: string;
  createdAt: string;
}

export interface EditablePlan {
  transcript: string;
  tasks: Array<{
    id: string;
    title: string;
    due_date: string | null;
    time: string | null;
    priority: Priority | null;
  }>;
  reminders: Array<{
    id: string;
    title: string;
    date: string | null;
    time: string | null;
  }>;
  ideas: Array<{
    id: string;
    text: string;
  }>;
  message_drafts: Array<{
    id: string;
    recipient: string;
    message: string;
  }>;
  questions: string[];
}

export interface StoredWorkspace {
  version: 1;
  tasks: SavedTask[];
  reminders: SavedReminder[];
  ideas: SavedIdea[];
  drafts: SavedDraft[];
  lastQuestions: string[];
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function aiPlanToEditable(plan: AIPlan): EditablePlan {
  return {
    transcript: plan.transcript,
    tasks: plan.tasks.map((t) => ({ ...t, id: createId() })),
    reminders: plan.reminders.map((r) => ({ ...r, id: createId() })),
    ideas: plan.ideas.map((text) => ({ id: createId(), text })),
    message_drafts: plan.message_drafts.map((d) => ({ ...d, id: createId() })),
    questions: [...plan.questions],
  };
}

export function formatTimeDisplay(time: string | null): string | null {
  if (!time) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function formatDateDisplay(date: string | null): string | null {
  if (!date) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function getUserTimeContext() {
  const now = new Date();
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const localDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const localTime = [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
  ].join(":");
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
  return { localDate, localTime, weekday, timeZone };
}
