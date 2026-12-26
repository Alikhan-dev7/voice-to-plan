import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  PlanServiceError,
  TimeContext,
  generatePlanFromAudio,
  generatePlanFromText,
} from "@/lib/gemini";
import { MAX_AUDIO_BYTES } from "@/lib/audio";

export const runtime = "nodejs";
export const maxDuration = 60;

const TimeContextSchema = z.object({
  localDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  localTime: z.string().regex(/^\d{2}:\d{2}$/),
  weekday: z.string().min(1).max(32),
  timeZone: z.string().min(1).max(100),
});

const TextRequestSchema = z.object({
  text: z.string().trim().min(1, "Please enter a note.").max(10000),
  context: TimeContextSchema,
});

function fallbackTimeContext(): TimeContext {
  const now = new Date();
  return {
    localDate: now.toISOString().slice(0, 10),
    localTime: now.toISOString().slice(11, 16),
    weekday: now.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" }),
    timeZone: "UTC",
  };
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";

    // Typed text flow
    if (contentType.includes("application/json")) {
      let body: unknown;
      try {
        body = await req.json();
      } catch {
        throw new PlanServiceError(
          "BAD_REQUEST",
          "Invalid JSON request body.",
          400
        );
      }

      const parsed = TextRequestSchema.safeParse(body);
      if (!parsed.success) {
        throw new PlanServiceError(
          "BAD_REQUEST",
          parsed.error.issues[0]?.message ||
            "Please provide valid text and date context.",
          400
        );
      }

      const plan = await generatePlanFromText(
        parsed.data.text,
        parsed.data.context ?? fallbackTimeContext()
      );
      return NextResponse.json({ plan });
    }

    // Voice recording flow (multipart/form-data)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const audioEntry = formData.get("audio");

      if (!(audioEntry instanceof Blob) || audioEntry.size === 0) {
        throw new PlanServiceError(
          "EMPTY_CONTENT",
          "No audio file was received. Please record again.",
          400
        );
      }

      if (audioEntry.size > MAX_AUDIO_BYTES) {
        throw new PlanServiceError(
          "AUDIO_TOO_LARGE",
          "That recording is too large (max 10 MB). Try keeping voice notes under 3 minutes.",
          413
        );
      }

      let context = fallbackTimeContext();
      const rawContext = formData.get("context");
      if (typeof rawContext === "string" && rawContext.trim()) {
        try {
          const parsedCtx = TimeContextSchema.safeParse(JSON.parse(rawContext));
          if (parsedCtx.success) {
            context = parsedCtx.data;
          }
        } catch {
          // Fall back to UTC context if malformed
        }
      }

      const mimeType = audioEntry.type || "audio/webm";
      const bytes = Buffer.from(await audioEntry.arrayBuffer());
      const plan = await generatePlanFromAudio(bytes, mimeType, context);
      return NextResponse.json({ plan });
    }

    throw new PlanServiceError(
      "BAD_REQUEST",
      "Unsupported request format. Send JSON text or multipart audio.",
      415
    );
  } catch (err) {
    if (err instanceof PlanServiceError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status }
      );
    }

    console.error("Unhandled /api/plan error:", err);
    return NextResponse.json(
      {
        error: {
          code: "MODEL_ERROR",
          message:
            "Something went wrong while creating your plan. Please try again.",
        },
      },
      { status: 500 }
    );
  }
}
