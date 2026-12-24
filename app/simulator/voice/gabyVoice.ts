"use client";

import { useEffect, useRef, useState } from "react";

const WAKE_WORD = /\b(?:gaby|gabby|gabi|gabbi)\b/i;

export type GabyVoiceResult =
  | { type: "WAKE" }
  | { type: "COMMAND"; command: string }
  | { type: "IGNORE" };

export class GabyVoiceProcessor {
  private waitingForCommandUntil = 0;

  process(text: string): GabyVoiceResult {
    const transcript = text.trim();

    if (!transcript) {
      return { type: "IGNORE" };
    }

    const wakeMatch = transcript.match(WAKE_WORD);

    if (wakeMatch) {
      const command = transcript
        .slice((wakeMatch.index ?? 0) + wakeMatch[0].length)
        .replace(/^[,\s.!?-]+/, "")
        .trim();

      if (command) {
        this.waitingForCommandUntil = 0;

        return {
          type: "COMMAND",
          command,
        };
      }

      this.waitingForCommandUntil = Date.now() + 10000;

      return { type: "WAKE" };
    }

    if (Date.now() < this.waitingForCommandUntil) {
      this.waitingForCommandUntil = 0;

      return {
        type: "COMMAND",
        command: transcript,
      };
    }

    return { type: "IGNORE" };
  }

  reset() {
    this.waitingForCommandUntil = 0;
  }
}

type GabyVoiceOptions = {
  canStart: () => boolean;
  onCommand: (
    command: string
  ) => string | void | Promise<string | void>;
  onWake: () => void;
  onError: (message: string) => void;
};

export function useGabyVoice(options: GabyVoiceOptions) {
  const [listening, setListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);

  const recognitionRef = useRef<any>(null);
  const voiceModeRef = useRef(false);
const commandInFlightRef = useRef(false);
  const processorRef = useRef(new GabyVoiceProcessor());
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const cancelSpeechRef = useRef<(() => void) | null>(null);

  const speechEnabled = false;

  function speakAnswer(
    answer: string,
    language: string
  ): Promise<void> {
    if (
      !speechEnabled ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      return Promise.resolve();
    }

    const text = answer
      .replace(/\*\*/g, "")
      .replace(/^\s*#{1,6}\s+/gm, "")
      .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
      .trim();

    if (!text) return Promise.resolve();

    return new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);

      utterance.lang = language;
      utterance.rate = 1;
      utterance.pitch = 1;

      let finished = false;

      const finish = () => {
        if (finished) return;

        finished = true;

        if (cancelSpeechRef.current === cancel) {
          cancelSpeechRef.current = null;
        }

        resolve();
      };

      const cancel = () => {
        finish();
        window.speechSynthesis.cancel();
      };

      cancelSpeechRef.current = cancel;

      utterance.onend = finish;

      utterance.onerror = (event) => {
        console.warn("Gaby speech playback:", event.error);
        finish();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    });
  }

  function stopVoice() {
    cancelSpeechRef.current?.();
    voiceModeRef.current = false;
    processorRef.current.reset();

    const recognition = recognitionRef.current;
    recognitionRef.current = null;

    setVoiceMode(false);
    setListening(false);

    try {
      recognition?.abort();
    } catch {}
  }

  function toggleVoiceMode() {
    if (voiceModeRef.current) {
      stopVoice();
      return;
    }

    if (!optionsRef.current.canStart()) return;

    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      optionsRef.current.onError(
        "Voice recognition is not supported in this browser."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = navigator.language || "en-US";

    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    recognition.continuous = !isMobile;
    recognition.interimResults = false;

    let networkRetryCount = 0;
    let recognitionStartedAt = 0;
    let restartDelay = 0;
    let pausedForReply = false;
    let recognitionEnded = false;
    let restartTimer: number | null = null;
    let recognitionEndCallback: (() => void) | null = null;

    function pauseMicrophone(): Promise<boolean> {
      pausedForReply = true;

      if (recognitionEnded) {
        return Promise.resolve(true);
      }

      return new Promise<boolean>((resolve) => {
        const finish = (ended: boolean) => {
          window.clearTimeout(timeout);
          recognitionEndCallback = null;
          resolve(ended);
        };

        const timeout = window.setTimeout(() => {
          finish(false);
        }, 2000);

        recognitionEndCallback = () => finish(true);

        try {
          recognition.abort();
        } catch {
          finish(false);
        }
      });
    }

    function resumeMicrophone() {
      if (
        isMobile ||
        pausedForReply ||
        !recognitionEnded ||
        !voiceModeRef.current ||
        recognitionRef.current !== recognition ||
        restartTimer !== null
      ) {
        return;
      }

      const delay = restartDelay || 250;
      restartDelay = 0;

      restartTimer = window.setTimeout(() => {
        restartTimer = null;

        if (
          pausedForReply ||
          !recognitionEnded ||
          !voiceModeRef.current ||
          recognitionRef.current !== recognition
        ) {
          return;
        }

        try {
          recognitionStartedAt = 0;
          recognitionEnded = false;
          recognition.start();
        } catch (error) {
          console.warn(
            "Gaby voice restart failed:",
            error
          );

          stopVoice();
        }
      }, delay);
    }

    recognition.onstart = () => {
      if (
        !voiceModeRef.current ||
        recognitionRef.current !== recognition
      ) {
        try {
          recognition.abort();
        } catch {}
        return;
      }

      recognitionStartedAt = Date.now();

      setListening(true);
      setVoiceMode(true);
    };

    recognition.onresult = (event: any) => {
      if (
        !voiceModeRef.current ||
        recognitionRef.current !== recognition
      ) {
        return;
      }

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];

        if (!result.isFinal) continue;

        const text = result[0]?.transcript?.trim();

        if (!text) continue;

        const voiceResult: GabyVoiceResult = isMobile
          ? processorRef.current.process(text)
          : {
              type: "COMMAND",
              command: text,
            };

        if (voiceResult.type === "IGNORE") {
          continue;
        }

        if (voiceResult.type === "WAKE") {
          optionsRef.current.onWake();
          continue;
        }

        if (voiceResult.type === "COMMAND") {
          if (commandInFlightRef.current) return;

          commandInFlightRef.current = true;

          const microphonePaused = isMobile
            ? Promise.resolve(false)
            : pauseMicrophone();

          void (async () => {
            try {
              const answer =
                await optionsRef.current.onCommand(
                  voiceResult.command
                );

              const paused = await microphonePaused;

              if (
                !isMobile &&
                paused &&
                typeof answer === "string" &&
                answer.trim() &&
                voiceModeRef.current &&
                recognitionRef.current === recognition
              ) {
                await speakAnswer(
                  answer,
                  recognition.lang
                );
              }
            } catch (error) {
              console.warn("Gaby voice command failed:", error);
            } finally {
              commandInFlightRef.current = false;

              pausedForReply = false;
              resumeMicrophone();
            }
          })();

          break;
        }

      }
    };

    recognition.onerror = (event: any) => {
      if (recognitionRef.current !== recognition) return;
      if (event.error === "no-speech") return;

      if (
        event.error === "aborted" &&
        pausedForReply
      ) {
        return;
      }

      console.warn(
        "Gaby voice recognition:",
        event.error
      );

      if (event.error === "network" && !isMobile) {
        if (
          recognitionStartedAt > 0 &&
          Date.now() - recognitionStartedAt >= 15000
        ) {
          networkRetryCount = 0;
        }

        if (networkRetryCount < 3) {
          networkRetryCount++;
          restartDelay = networkRetryCount * 1000;

          setListening(false);
          return;
        }
      }

      stopVoice();
    };

    recognition.onend = () => {
      recognitionEnded = true;
      recognitionEndCallback?.();

      if (recognitionRef.current !== recognition) return;

      setListening(false);

      if (isMobile) {
        voiceModeRef.current = false;
        recognitionRef.current = null;

        setVoiceMode(false);
        return;
      }

      resumeMicrophone();
    };

    recognitionRef.current = recognition;
    voiceModeRef.current = true;

    setVoiceMode(true);

    try {
      recognition.start();
    } catch {
      stopVoice();
    }
  }

  useEffect(() => {
    return () => {
      cancelSpeechRef.current?.();
      voiceModeRef.current = false;

      const recognition = recognitionRef.current;
      recognitionRef.current = null;

      try {
        recognition?.abort();
      } catch {}
    };
  }, []);

  return {
    listening,
    voiceMode,
    toggleVoiceMode,
    stopVoice,
  };
}