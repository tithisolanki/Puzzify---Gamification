"use client";

import { useEffect, useRef } from "react";

// Looping background track: "Game - Game Music" by vaitsez, from Pixabay
// (https://pixabay.com/music/orchestral-game-game-music-574073/), Pixabay Content License.
export const MUSIC_SRC = "/audio/game-music.mp3";

const MUSIC_VOLUME = 0.35;
const FADE_SECONDS = 1.2;

export function useBackgroundMusic(enabled: boolean) {
  const enabledRef = useRef(enabled);
  const controlsRef = useRef<{ setEnabled: (on: boolean) => void } | null>(null);

  useEffect(() => {
    const audio = new Audio(MUSIC_SRC);
    audio.loop = true;
    // Download only when music actually starts (the file is a few MB).
    audio.preload = "none";

    // Volume goes through Web Audio so fades also work on iPhone,
    // where an <audio> element's own volume cannot be changed.
    let ctx: AudioContext | null = null;
    let gain: GainNode | null = null;
    let pauseTimer: ReturnType<typeof setTimeout> | null = null;

    const ensureGraph = () => {
      if (ctx) return true;
      const AudioCtor = window.AudioContext
        || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return false;
      ctx = new AudioCtor();
      gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(audio).connect(gain);
      gain.connect(ctx.destination);
      return true;
    };

    const fadeTo = (target: number) => {
      if (!ctx || !gain) return;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + FADE_SECONDS);
    };

    const play = () => {
      if (!ensureGraph() || !ctx) return;
      if (pauseTimer) {
        clearTimeout(pauseTimer);
        pauseTimer = null;
      }
      ctx.resume().catch(() => {});
      // Rejected until the user has interacted with the page; the gesture listener retries.
      audio.play().then(() => fadeTo(MUSIC_VOLUME)).catch(() => {});
    };

    const stop = () => {
      if (!ctx) return;
      fadeTo(0);
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = setTimeout(() => audio.pause(), FADE_SECONDS * 1000 + 100);
    };

    // Browsers only allow sound after the user interacts with the page.
    const onGesture = () => {
      if (enabledRef.current && audio.paused) play();
    };
    // Pause while the tab is hidden; pick up again when it comes back.
    const onVisibility = () => {
      if (document.hidden) {
        audio.pause();
      } else if (enabledRef.current && ctx) {
        play();
      }
    };
    const onError = () => {
      console.warn(`Background music could not be loaded from ${MUSIC_SRC}`);
    };

    controlsRef.current = {
      setEnabled: (on: boolean) => {
        if (on) {
          // Can start right away if the user has already interacted with the page.
          const activated = navigator.userActivation?.hasBeenActive ?? true;
          if (ctx || activated) play();
        } else {
          stop();
        }
      },
    };

    window.addEventListener("pointerdown", onGesture);
    window.addEventListener("keydown", onGesture);
    document.addEventListener("visibilitychange", onVisibility);
    audio.addEventListener("error", onError);

    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      document.removeEventListener("visibilitychange", onVisibility);
      audio.removeEventListener("error", onError);
      if (pauseTimer) clearTimeout(pauseTimer);
      controlsRef.current = null;
      audio.pause();
      audio.removeAttribute("src");
      ctx?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    controlsRef.current?.setEnabled(enabled);
  }, [enabled]);
}
