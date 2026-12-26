"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_MS,
  isAudioLikelySilent,
  isRecordingSupported,
  selectSupportedMimeType,
} from "@/lib/audio";

export interface RecorderError {
  code:
    | "UNSUPPORTED_BROWSER"
    | "PERMISSION_DENIED"
    | "NO_MICROPHONE"
    | "TOO_SHORT"
    | "SILENT_AUDIO"
    | "RECORDING_FAILED";
  title: string;
  message: string;
}

export interface RecordedClip {
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
  previewUrl: string;
}

interface UseRecorderOptions {
  onComplete: (clip: RecordedClip) => void;
  onError: (err: RecorderError) => void;
}

export function useRecorder({ onComplete, onError }: UseRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [unsupported, setUnsupported] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const cancelledRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onErrorRef.current = onError;
  }, [onComplete, onError]);

  useEffect(() => {
    setUnsupported(!isRecordingSupported());
  }, []);

  const stopMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const releaseStream = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    stopMeter();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, [stopMeter]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      releaseStream();
    };
  }, [releaseStream]);

  const stop = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      cancelledRef.current = false;
      recorder.stop();
    }
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      releaseStream();
    }
    chunksRef.current = [];
    setIsRecording(false);
    setElapsedSeconds(0);
  }, [releaseStream]);

  const start = useCallback(async () => {
    if (!isRecordingSupported()) {
      setUnsupported(true);
      onErrorRef.current({
        code: "UNSUPPORTED_BROWSER",
        title: "Voice recording not supported",
        message:
          "This browser doesn't support microphone recording. Try Chrome, Safari, or Firefox — or use Type instead below.",
      });
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        onErrorRef.current({
          code: "PERMISSION_DENIED",
          title: "Microphone access blocked",
          message:
            "Allow microphone permission in your browser's site settings (the lock icon in the address bar), then try again — or use Type instead below.",
        });
        return;
      }
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        onErrorRef.current({
          code: "NO_MICROPHONE",
          title: "No microphone found",
          message:
            "We couldn't detect a microphone on this device. Connect one or use Type instead below.",
        });
        return;
      }
      onErrorRef.current({
        code: "RECORDING_FAILED",
        title: "Could not start recording",
        message:
          "Your microphone couldn't be accessed right now. Check if another app is using it, or use Type instead below.",
      });
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    cancelledRef.current = false;

    const preferredMime = selectSupportedMimeType();
    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      releaseStream();
      onErrorRef.current({
        code: "RECORDING_FAILED",
        title: "Could not start recording",
        message:
          "Your browser couldn't initialize the audio recorder. You can still use Type instead below.",
      });
      return;
    }

    mediaRecorderRef.current = recorder;
    const effectiveMime = recorder.mimeType || preferredMime || "audio/webm";

    // Optional live level meter for visual ring feedback
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        const source = ctx.createMediaStreamSource(stream);
        source.connect(analyser);
        audioCtxRef.current = ctx;
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / (data.length * 255);
          setAudioLevel(Math.min(1, avg * 2.4));
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }
    } catch {
      // Visual meter is non-critical
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      releaseStream();
      setIsRecording(false);
      setElapsedSeconds(0);
      onErrorRef.current({
        code: "RECORDING_FAILED",
        title: "Recording interrupted",
        message:
          "Something interrupted the recording. Please try again or use Type instead.",
      });
    };

    recorder.onstop = async () => {
      const wasCancelled = cancelledRef.current;
      const durationMs = Date.now() - startTimeRef.current;
      const recordedChunks = [...chunksRef.current];
      chunksRef.current = [];
      releaseStream();
      setIsRecording(false);

      if (wasCancelled) {
        setElapsedSeconds(0);
        return;
      }

      if (durationMs < MIN_RECORDING_MS) {
        setElapsedSeconds(0);
        onErrorRef.current({
          code: "TOO_SHORT",
          title: "Recording was too short",
          message:
            "Try recording for at least 2 seconds so I can catch what you said.",
        });
        return;
      }

      const blob = new Blob(recordedChunks, { type: effectiveMime });
      if (blob.size === 0) {
        setElapsedSeconds(0);
        onErrorRef.current({
          code: "SILENT_AUDIO",
          title: "No audio captured",
          message:
            "The recording came out empty. Check your microphone input and try again.",
        });
        return;
      }

      const likelySilent = await isAudioLikelySilent(blob);
      if (likelySilent) {
        setElapsedSeconds(0);
        onErrorRef.current({
          code: "SILENT_AUDIO",
          title: "That sounded silent",
          message:
            "I couldn't hear any speech in that recording. Check your mic isn't muted and try again.",
        });
        return;
      }

      const previewUrl = URL.createObjectURL(blob);
      onCompleteRef.current({
        blob,
        mimeType: effectiveMime,
        durationSeconds: Math.round(durationMs / 1000),
        previewUrl,
      });
    };

    startTimeRef.current = Date.now();
    setElapsedSeconds(0);
    setIsRecording(true);
    recorder.start(250);

    timerRef.current = setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      if (secs >= MAX_RECORDING_SECONDS) {
        setElapsedSeconds(MAX_RECORDING_SECONDS);
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } else {
        setElapsedSeconds(secs);
      }
    }, 250);
  }, [releaseStream]);

  return {
    isRecording,
    elapsedSeconds,
    audioLevel,
    unsupported,
    start,
    stop,
    cancel,
    resetTimer: useCallback(() => setElapsedSeconds(0), []),
  };
}
