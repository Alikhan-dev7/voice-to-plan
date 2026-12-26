import { z } from "zod";
import { PrioritySchema, StoredWorkspace } from "./schema";

export const WORKSPACE_STORAGE_KEY = "voice-to-plan:v1";

const SavedTaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  due_date: z.string().nullable(),
  time: z.string().nullable(),
  priority: PrioritySchema.nullable(),
  completed: z.boolean(),
  createdAt: z.string(),
});

const SavedReminderSchema = z.object({
  id: z.string(),
  title: z.string(),
  date: z.string().nullable(),
  time: z.string().nullable(),
  completed: z.boolean(),
  createdAt: z.string(),
});

const SavedIdeaSchema = z.object({
  id: z.string(),
  text: z.string(),
  createdAt: z.string(),
});

const SavedDraftSchema = z.object({
  id: z.string(),
  recipient: z.string(),
  message: z.string(),
  createdAt: z.string(),
});

const StoredWorkspaceSchema = z.object({
  version: z.literal(1),
  tasks: z.array(SavedTaskSchema),
  reminders: z.array(SavedReminderSchema),
  ideas: z.array(SavedIdeaSchema),
  drafts: z.array(SavedDraftSchema),
  lastQuestions: z.array(z.string()),
});

export function createEmptyWorkspace(): StoredWorkspace {
  return {
    version: 1,
    tasks: [],
    reminders: [],
    ideas: [],
    drafts: [],
    lastQuestions: [],
  };
}

export function loadWorkspace(): StoredWorkspace {
  if (typeof window === "undefined") {
    return createEmptyWorkspace();
  }

  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) {
      return createEmptyWorkspace();
    }
    const parsed = JSON.parse(raw);
    const validated = StoredWorkspaceSchema.safeParse(parsed);
    if (!validated.success) {
      return createEmptyWorkspace();
    }
    return validated.data;
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(workspace: StoredWorkspace): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify(workspace)
    );
    return true;
  } catch {
    return false;
  }
}
