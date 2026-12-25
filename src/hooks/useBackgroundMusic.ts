"use client";

import { useEffect, useRef } from "react";

// Endless ambient synth loop, generated with the Web Audio API (no audio files).
// Am - F - C - G, one chord per bar: a soft pad, a bass note and a gentle arpeggio.

const BPM = 84;
const STEP = 60 / BPM / 2; // one eighth note, in seconds
const STEPS_PER_BAR = 8;
const BAR = STEP * STEPS_PER_BAR;
const MUSIC_VOLUME = 0.18;
const FADE_SECONDS = 1.2;

// MIDI note numbers
const CHORDS = [
  [57, 60, 64], // A minor
  [57, 60, 65], // F (1st inversion)
  [55, 60, 64], // C (2nd inversion)
  [55, 59, 62], // G
];
const BASS = [45, 41, 48, 43];
const ARP_PATTERN = [0, 1, 2, 1, 2, 1, 0, 1];

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

function playPad(ctx: AudioContext, out: AudioNode, freq: number, t: number, dur: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.05, t + 1.2);
  env.gain.setValueAtTime(0.05, t + dur - 0.6);
  env.gain.linearRampToValueAtTime(0, t + dur + 0.6);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  filter.connect(env);
  env.connect(out);

  for (const detune of [-7, 7]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(t);
    osc.stop(t + dur + 0.7);
  }
}

function playBass(ctx: AudioContext, out: AudioNode, freq: number, t: number, dur: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.16, t + 0.05);
  env.gain.exponentialRampToValueAtTime(0.001, t + dur);
  env.connect(out);

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = freq;
  osc.connect(env);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function playPluck(ctx: AudioContext, out: AudioNode, freq: number, t: number) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.045, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
  env.connect(out);

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;
  osc.connect(env);
  osc.start(t);
  osc.stop(t + 0.5);
}

function scheduleStep(ctx: AudioContext, out: AudioNode, step: number, t: number) {
  const bar = Math.floor(step / STEPS_PER_BAR) % CHORDS.length;
  const stepInBar = step % STEPS_PER_BAR;
  const chord = CHORDS[bar];

  if (stepInBar === 0) {
    chord.forEach((note) => playPad(ctx, out, midiToHz(note), t, BAR));
    playBass(ctx, out, midiToHz(BASS[bar]), t, BAR * 0.9);
  }
  playPluck(ctx, out, midiToHz(chord[ARP_PATTERN[stepInBar]] + 12), t);
}

export function useBackgroundMusic(enabled: boolean) {
  const enabledRef = useRef(enabled);
  const controlsRef = useRef<{ setEnabled: (on: boolean) => void } | null>(null);

  useEffect(() => {
    let ctx: AudioContext | null = null;
    let master: GainNode | null = null;
    let scheduler: ReturnType<typeof setInterval> | null = null;
    let suspendTimer: ReturnType<typeof setTimeout> | null = null;
    let nextTime = 0;
    let step = 0;

    const tick = () => {
      if (!ctx || !master) return;
      // Never schedule into the past (e.g. after the tab was in the background).
      if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
      while (nextTime < ctx.currentTime + 0.4) {
        scheduleStep(ctx, master, step, nextTime);
        nextTime += STEP;
        step++;
      }
    };

    const ensureContext = () => {
      if (ctx) return ctx;
      const AudioCtor = window.AudioContext
        || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      nextTime = ctx.currentTime + 0.1;
      scheduler = setInterval(tick, 100);
      return ctx;
    };

    const fadeTo = (target: number) => {
      if (!ctx || !master) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(target, now + FADE_SECONDS);
    };

    const play = () => {
      const c = ensureContext();
      if (!c) return;
      if (suspendTimer) {
        clearTimeout(suspendTimer);
        suspendTimer = null;
      }
      c.resume().catch(() => {});
      fadeTo(MUSIC_VOLUME);
    };

    const stop = () => {
      if (!ctx) return;
      fadeTo(0);
      // Suspend after the fade so the loop uses no CPU while muted.
      if (suspendTimer) clearTimeout(suspendTimer);
      suspendTimer = setTimeout(() => {
        ctx?.suspend().catch(() => {});
      }, FADE_SECONDS * 1000 + 100);
    };

    // Browsers only allow sound after the user interacts with the page.
    const onGesture = () => {
      if (enabledRef.current && (!ctx || ctx.state !== "running")) play();
    };
    // Pause while the tab is hidden; pick up again when it comes back.
    const onVisibility = () => {
      if (document.hidden) {
        ctx?.suspend().catch(() => {});
      } else if (enabledRef.current && ctx) {
        play();
      }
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

    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
      document.removeEventListener("visibilitychange", onVisibility);
      if (scheduler) clearInterval(scheduler);
      if (suspendTimer) clearTimeout(suspendTimer);
      controlsRef.current = null;
      ctx?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    controlsRef.current?.setEnabled(enabled);
  }, [enabled]);
}
