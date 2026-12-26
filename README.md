# Voice-to-Plan

A calm, mobile-first web app that turns messy voice notes (including mixed **English and Urdu / Roman Urdu** in the same sentence) into an organized, editable daily plan saved right in your browser.

No login. No database. Your Gemini API key stays strictly on the server.

---

## What It Does

1. **Record up to 3 minutes** with a large mobile-friendly button, live timer, `Stop` / `Cancel`, and subtle live audio level ring (or use **Type instead** for the exact same planner).
2. **Process with Gemini** via a server-side Next.js API route (`POST /api/plan`) using the official `@google/genai` SDK and Zod-validated structured JSON output.
3. **Review and edit** the transcript (kept in the languages spoken), **tasks**, **reminders**, **ideas**, **message drafts** (with Copy — never sent automatically), and **clarifying questions** for missing or ambiguous details (like whether *"kal"* meant yesterday or tomorrow).
4. **Save to `localStorage`** so tasks can be ticked off on the home screen, edited inline, quick-added, cleared when done, or deleted — all persisted across reloads.

Built-in protections handle:
- Denied microphone permission or missing microphone (with one-tap jump to **Type instead**)
- Unsupported browsers
- Very short (< 1.5s) or silent recordings (checked client-side before calling the API)
- Offline / network failures, rate limits, missing/invalid API keys, and invalid AI output
- **Zero lost recordings** — if a request fails or is cancelled, your recording stays available in an inline audio player with a **Try again** button

---

## Tech Stack

- **Next.js (App Router)** + **TypeScript** + **Tailwind CSS v4**
- **`@google/genai`** (official Google GenAI Node.js SDK, server-side only)
- **`zod`** (v4, generating `responseJsonSchema` via `z.toJSONSchema` + runtime validation)
- **`lucide-react`** (icons)
- **Browser `localStorage`** (versioned under `voice-to-plan:v1`)

---

## Prerequisites

- **Node.js 22+** (required by `@google/genai`; tested on Node 24)
- **npm**
- A **Gemini API key** from Google AI Studio

---

## Setup Steps

### 1. Install dependencies

```bash
cd voice-to-plan
npm install
```

### 2. Get a Gemini API key

1. Go to [Google AI Studio — API Keys](https://aistudio.google.com/apikey).
2. Sign in with your Google account.
3. Click **Create API key** (choose or create a Google Cloud project if prompted).
4. Copy the generated key. Keep it secret — never commit it to Git or prefix it with `NEXT_PUBLIC_`.

### 3. Add the API key to `.env.local`

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

*(On Windows PowerShell: `Copy-Item .env.example .env.local`)*

Open `.env.local` and paste your key:

```env
GEMINI_API_KEY=your_api_key_here

# Optional: override the default Gemini model
# Default: gemini-4-hydrogen
# Alternatives: gemini-3.8-flash, gemini-3.5-flash-lite
# GEMINI_MODEL=gemini-4-hydrogen
```

> **Note:** `.env.local` is ignored by Git so your key won't be committed. Restart the dev server whenever you change `.env.local`.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For testing on a phone on the same Wi-Fi, note that mobile browsers require **HTTPS** (or `localhost`) to grant microphone permission via `getUserMedia`. You can still use **Type instead** over plain HTTP, or expose the dev server through an HTTPS tunnel when testing phone mic recording.

---

## Supported Audio Formats

At runtime the recorder picks the first format supported by the user's browser and normalizes the MIME type (stripping `;codecs=...` parameters) before sending inline base64 audio to Gemini:

- `audio/webm` (Chrome, Android, Edge, Firefox)
- `audio/mp4` / `audio/m4a` (Safari / iOS)
- `audio/ogg` (Opus fallback)
- `audio/wav`, `audio/mp3`, `audio/aac`, `audio/flac`

The server enforces a **10 MB raw audio limit** (a 3-minute voice note is typically ~0.7–3 MB, well under Gemini's 20 MB inline request limit).

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server on `http://localhost:3000` |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run TypeScript type checking |

---

## Plan JSON Format

Every response from `POST /api/plan` is validated against `AIPlanSchema` in `src/lib/schema.ts`:

```json
{
  "transcript": "Kal subah 10 baje Dr. Ahmed ke saath lab meeting hai...",
  "tasks": [
    {
      "title": "Attend lab meeting with Dr. Ahmed",
      "due_date": "2026-12-24",
      "time": "10:00",
      "priority": null
    }
  ],
  "reminders": [
    {
      "title": "Call Ammi",
      "date": "2026-12-23",
      "time": "18:00"
    }
  ],
  "ideas": ["Add Urdu support to final year project reminders"],
  "message_drafts": [
    {
      "recipient": "Bilal",
      "message": "Bhai, main 15 minute late aaunga."
    }
  ],
  "questions": [
    "Which day should the message to Bilal be sent?"
  ]
}
```

---

## Troubleshooting

- **"API key not configured"**: Make sure `.env.local` exists in the project root, defines `GEMINI_API_KEY=...`, and restart `npm run dev`.
- **"Invalid API key"**: Verify the key you pasted from Google AI Studio has no extra spaces or quotes.
- **Model not found / unavailable**: Set `GEMINI_MODEL=gemini-3.8-flash` (or another active multimodal Flash model from the [Gemini API models docs](https://ai.google.dev/gemini-api/docs/models)) in `.env.local` and restart.
- **"Rate limit reached"**: Wait a few seconds and tap **Try again** — your recording or typed note is preserved.
- **"Microphone access blocked"**: Click the lock/site-info icon in the browser address bar, allow **Microphone**, and reload.

---

## Not in Version 1

- Accounts / authentication
- Calendar sync
- Push notifications
- Payments
