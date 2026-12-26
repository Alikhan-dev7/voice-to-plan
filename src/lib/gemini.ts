import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { AIPlan, AIPlanSchema } from "./schema";

export interface TimeContext {
  localDate: string; // YYYY-MM-DD
  localTime: string; // HH:MM
  weekday: string;
  timeZone: string;
}

export type PlanErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "RATE_LIMITED"
  | "INVALID_AI_OUTPUT"
  | "EMPTY_CONTENT"
  | "MODEL_ERROR"
  | "BAD_REQUEST"
  | "AUDIO_TOO_LARGE"
  | "UNSUPPORTED_AUDIO";

export class PlanServiceError extends Error {
  code: PlanErrorCode;
  status: number;

  constructor(code: PlanErrorCode, message: string, status: number) {
    super(message);
    this.name = "PlanServiceError";
    this.code = code;
    this.status = status;
  }
}

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

function getSystemInstruction(ctx: TimeContext): string {
  return [
    "You are Voice-to-Plan, a calm, accurate daily planning assistant for busy students and professionals who frequently mix English and Urdu (or Roman Urdu) in the same sentence.",
    "",
    `USER LOCAL CONTEXT:`,
    `- Current local date: ${ctx.localDate} (${ctx.weekday})`,
    `- Current local time: ${ctx.localTime}`,
    `- Time zone: ${ctx.timeZone}`,
    "",
    "STRICT RULES (never break these):",
    "1. NEVER invent names, recipients, dates, times, priorities, or tasks that the user did not actually mention.",
    "2. If a detail is missing or ambiguous (e.g., deadline time, which day, who to message, or unclear intent), set that field to null and add a short, clear clarifying question in `questions`.",
    "3. Resolve relative date words ('today', 'aaj', 'tomorrow', 'parso', weekday names, 'next Monday', etc.) strictly from the user's current local date and time zone above.",
    "4. Handle the Urdu/Hindi word 'kal' carefully using verb tense and context:",
    "   - Future context (e.g., 'kal submit karna hai', 'kal milenge', 'kal call karunga') means TOMORROW.",
    "   - Past context (e.g., 'kal bhej diya tha', 'kal class thi', 'kal kiya tha') means YESTERDAY — do NOT turn already-completed past events into future tasks unless there is a follow-up action.",
    "   - If 'kal' is genuinely ambiguous, leave `due_date`/`date` as null and ask a clarifying question in `questions`.",
    "5. Keep `transcript` faithful to the exact languages spoken/written (mix of English, Urdu script, or Roman Urdu). Do NOT translate the transcript into English only.",
    "6. Write `tasks[].title`, `reminders[].title`, `ideas`, and `questions` in clear, short, actionable English.",
    "7. For `message_drafts`, write a ready-to-copy message matching the user's tone and language (English or Roman Urdu/Urdu as implied). NEVER claim a message was sent.",
    "8. Only set `priority` ('low' | 'medium' | 'high') if urgency is clearly expressed (e.g., 'urgent', 'zaroori', 'ASAP', 'exam tomorrow'). Otherwise set `priority` to null.",
    "9. If the input has no intelligible speech or actionable/meaningful content, return an empty transcript string, empty arrays, and add a question saying no clear speech or note was detected.",
  ].join("\n");
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new PlanServiceError(
      "MISSING_API_KEY",
      "The server is missing GEMINI_API_KEY. Add it to .env.local and restart the dev server.",
      500
    );
  }
  return new GoogleGenAI({ apiKey });
}

function getModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

function mapGeminiError(err: unknown): PlanServiceError {
  if (err instanceof PlanServiceError) return err;

  const rawMessage =
    err instanceof Error ? err.message : "Unexpected Gemini API error.";
  const lower = rawMessage.toLowerCase();
  const statusHint =
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof (err as { status?: unknown }).status === "number"
      ? (err as { status: number }).status
      : undefined;

  if (
    statusHint === 401 ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key") ||
    lower.includes("api_key_invalid")
  ) {
    return new PlanServiceError(
      "INVALID_API_KEY",
      "Your GEMINI_API_KEY was rejected. Check the key in .env.local and restart the server.",
      401
    );
  }

  if (
    statusHint === 429 ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return new PlanServiceError(
      "RATE_LIMITED",
      "Too many requests right now (rate limit reached). Wait a few seconds and try again.",
      429
    );
  }

  return new PlanServiceError(
    "MODEL_ERROR",
    "Could not generate your plan from the AI service right now. Please try again.",
    502
  );
}

function parseAndValidatePlan(rawText: string | undefined): AIPlan {
  if (!rawText || !rawText.trim()) {
    throw new PlanServiceError(
      "INVALID_AI_OUTPUT",
      "The AI returned an empty response. Please try again.",
      502
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new PlanServiceError(
      "INVALID_AI_OUTPUT",
      "The AI returned invalid JSON that could not be read. Please try again.",
      502
    );
  }

  const validated = AIPlanSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new PlanServiceError(
      "INVALID_AI_OUTPUT",
      "The AI response did not match the expected plan format. Please try again.",
      502
    );
  }

  return validated.data;
}

const planJsonSchema = z.toJSONSchema(AIPlanSchema);

export async function generatePlanFromText(
  text: string,
  timeContext: TimeContext
): Promise<AIPlan> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new PlanServiceError(
      "EMPTY_CONTENT",
      "Please enter a note before creating a plan.",
      400
    );
  }

  const ai = getGenAIClient();
  const model = getModelName();

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          text: `Organize the following note into the required JSON plan format. Keep the transcript faithful to the note.\n\nNOTE:\n${trimmed}`,
        },
      ],
      config: {
        systemInstruction: getSystemInstruction(timeContext),
        responseMimeType: "application/json",
        responseJsonSchema: planJsonSchema,
        temperature: 0.2,
      },
    });

    return parseAndValidatePlan(response.text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/m4a",
  "audio/ogg",
  "audio/wav",
  "audio/mp3",
  "audio/aac",
  "audio/flac",
]);

export function normalizeAudioMimeType(rawMimeType: string): string {
  const base = rawMimeType.split(";")[0].trim().toLowerCase();
  if (base === "audio/x-m4a" || base === "audio/mp4a-latm") return "audio/m4a";
  if (base === "audio/mpeg" || base === "audio/mpga") return "audio/mp3";
  if (base === "audio/opus") return "audio/ogg";
  if (base === "audio/x-wav" || base === "audio/wave") return "audio/wav";
  if (base === "audio/x-aac") return "audio/aac";
  return base;
}

export async function generatePlanFromAudio(
  audioBytes: Buffer,
  rawMimeType: string,
  timeContext: TimeContext
): Promise<AIPlan> {
  if (!audioBytes || audioBytes.length === 0) {
    throw new PlanServiceError(
      "EMPTY_CONTENT",
      "The uploaded audio file was empty. Please record again.",
      400
    );
  }

  const mimeType = normalizeAudioMimeType(rawMimeType);
  if (!ALLOWED_AUDIO_MIME_TYPES.has(mimeType)) {
    throw new PlanServiceError(
      "UNSUPPORTED_AUDIO",
      `Unsupported audio format (${mimeType || "unknown"}). Try recording in Chrome, Safari, or Firefox.`,
      415
    );
  }

  const ai = getGenAIClient();
  const model = getModelName();

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            mimeType,
            data: audioBytes.toString("base64"),
          },
        },
        {
          text: "Transcribe this voice note faithfully in the languages spoken (English, Urdu, or Roman Urdu mixed naturally), then organize it into the required JSON plan format following all rules.",
        },
      ],
      config: {
        systemInstruction: getSystemInstruction(timeContext),
        responseMimeType: "application/json",
        responseJsonSchema: planJsonSchema,
        temperature: 0.2,
      },
    });

    const plan = parseAndValidatePlan(response.text);
    const hasContent =
      plan.transcript.trim().length > 0 ||
      plan.tasks.length > 0 ||
      plan.reminders.length > 0 ||
      plan.ideas.length > 0 ||
      plan.message_drafts.length > 0;

    if (!hasContent) {
      throw new PlanServiceError(
        "EMPTY_CONTENT",
        "No clear speech was detected in the recording. Please try speaking closer to the mic.",
        422
      );
    }

    return plan;
  } catch (err) {
    throw mapGeminiError(err);
  }
}
