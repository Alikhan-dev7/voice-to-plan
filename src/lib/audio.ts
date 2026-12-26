export const MIN_RECORDING_MS = 1500;
export const MAX_RECORDING_SECONDS = 180; // 3 minutes
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB raw safety limit

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
];

export function isRecordingSupported(): boolean {
  if (typeof window === "undefined") return true;
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
}

export function selectSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  for (const type of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

export function getAudioFileExtension(mimeType: string): string {
  const base = mimeType.split(";")[0].trim().toLowerCase();
  if (base.includes("mp4") || base.includes("m4a")) return "m4a";
  if (base.includes("ogg")) return "ogg";
  if (base.includes("wav")) return "wav";
  if (base.includes("mp3") || base.includes("mpeg")) return "mp3";
  return "webm";
}

/**
 * Checks whether a recorded Blob appears completely silent using Web Audio API.
 * Fails open (returns false) if the browser cannot decode the container format.
 */
export async function isAudioLikelySilent(blob: Blob): Promise<boolean> {
  if (blob.size === 0) return true;
  if (typeof window === "undefined") return false;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return false;

  let ctx: AudioContext | null = null;
  try {
    const arrayBuffer = await blob.arrayBuffer();
    ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (audioBuffer.length === 0) return true;

    let sumSquares = 0;
    let peak = 0;
    let sampleCount = 0;

    for (let ch = 0; ch < audioBuffer.numberOfChannels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      // Sample evenly up to ~120k points per channel for fast mobile analysis
      const stride = Math.max(1, Math.floor(data.length / 120000));
      for (let i = 0; i < data.length; i += stride) {
        const s = Math.abs(data[i]);
        if (s > peak) peak = s;
        sumSquares += s * s;
        sampleCount++;
      }
    }

    if (sampleCount === 0) return true;
    const rms = Math.sqrt(sumSquares / sampleCount);
    return peak < 0.008 && rms < 0.0015;
  } catch {
    // Container codec couldn't be decoded client-side — let the server/AI judge it
    return false;
  } finally {
    if (ctx) {
      await ctx.close().catch(() => {});
    }
  }
}
