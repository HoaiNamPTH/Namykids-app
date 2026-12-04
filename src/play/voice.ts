import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { REAL_SOUNDS } from "./animal-sounds";
import type { ItemId } from "./items";
import { RECORDED_LINES } from "./recorded-lines";
import { chooseFemaleVietnamese } from "./voice-pick";

/** PO decision 22/11/2026: warm female Vietnamese voice, slowed to 0.7. */
export const VOICE_RATE = 0.7;
export const VOICE_PITCH = 1;

/**
 * PO decision 27/11/2026: lines that have a recording play in the ElevenLabs "Vita" voice
 * (rendered on a paid plan, commercial use allowed); every other line still uses the device voice.
 */
export const USE_RECORDED_VOICE = true;


export type VoiceStatus = "unknown" | "female" | "none";

let picked: Speech.Voice | null = null;
let status: VoiceStatus = "unknown";
let pending: Promise<Speech.Voice | null> | null = null;
const listeners = new Set<(s: VoiceStatus) => void>();


function resolveVoice(): Promise<Speech.Voice | null> {
  if (status !== "unknown") return Promise.resolve(picked);
  pending ??= lookUpVoice();
  return pending;
}

async function lookUpVoice(): Promise<Speech.Voice | null> {
  try {
    // On web, expo-speech waits for "voiceschanged", which never fires on a browser
    // with no voices at all. Without this cap every speak() would hang and the game would freeze.
    const voices = await Promise.race([
      Speech.getAvailableVoicesAsync(),
      new Promise<Speech.Voice[]>((r) => setTimeout(() => r([]), 1500)),
    ]);
    picked = chooseFemaleVietnamese(voices);
  } catch {
    picked = null;
  }
  // iOS ships "Linh" (female vi-VN) and uses it for language "vi-VN" even when not listed.
  status = picked || Platform.OS !== "web" ? "female" : "none";
  listeners.forEach((fn) => fn(status));
  return picked;
}

export function onVoiceStatus(fn: (s: VoiceStatus) => void): () => void {
  listeners.add(fn);
  if (status !== "unknown") fn(status);
  else void resolveVoice();
  return () => listeners.delete(fn);
}

/**
 * Speak one line. Stops whatever was playing so lines never overlap.
 * Resolves when the line has been said (or would have been, when no voice is available).
 */
let voiceOn = true;
/** Sound settings: the guide's voice can be turned off by a grown-up. */
export function isVoiceOn(): boolean { return voiceOn; }
export function setVoiceOn(on: boolean): void {
  voiceOn = on;
  if (!on) stopSpeaking();
}

let generation = 0;
/** Goes up on every speak(), so a caller can tell whether someone spoke over its line. */
export function speechGeneration(): number { return generation; }

/** How far (0 to 1) the line being said has got, reported while it plays. Used to light up the word being read. */
export type SpeechProgress = (fraction: number, seconds?: number) => void;
const PROGRESS_EVERY_MS = 80;

/** Reports progress from the time passed, for when there is no clip to ask. Returns a stop function. */
function tickByClock(ms: number, onProgress: SpeechProgress | undefined): () => void {
  if (!onProgress) return () => undefined;
  const start = Date.now();
  onProgress(0);
  const id = setInterval(() => onProgress(Math.min(1, (Date.now() - start) / ms)), PROGRESS_EVERY_MS);
  return () => clearInterval(id);
}

/**
 * `rate` below 1 reads slower (Nam 04/12/2026: đồng dao "Chậm"). The pitch is kept, so Vita's voice
 * is stretched, not lowered.
 */
export async function speak(text: string, onProgress?: SpeechProgress, rate = 1): Promise<void> {
  generation += 1;
  const estimate = (900 + text.length * 95) / rate;
  if (!voiceOn) return waitWithProgress(600, onProgress);
  const recording = USE_RECORDED_VOICE ? RECORDED_LINES[text.trim()] : undefined;
  if (recording !== undefined) return playRecording(recording, estimate, onProgress, rate);
  const voice = await resolveVoice();
  if (status === "none") return waitWithProgress(Math.min(estimate, 2500), onProgress);
  stopSpeaking();
  return new Promise((resolve) => {
    let finished = false;
    let stopTick = tickByClock(estimate, onProgress);
    const done = () => { if (!finished) { finished = true; stopTick(); resolve(); } };
    setTimeout(done, estimate * 1.6);
    // Where the device voice reports each word, follow it instead of the clock.
    const onBoundary = onProgress ? (ev: { charIndex?: number }) => {
      if (typeof ev?.charIndex !== "number" || finished) return;
      stopTick();
      stopTick = () => undefined;
      onProgress(Math.min(1, (ev.charIndex + 1) / Math.max(1, text.length)));
    } : undefined;
    Speech.speak(text, { language: "vi-VN", rate: VOICE_RATE * rate, pitch: VOICE_PITCH, voice: voice?.identifier, onDone: done, onStopped: done, onError: done, onBoundary });
  });
}

function waitWithProgress(ms: number, onProgress: SpeechProgress | undefined): Promise<void> {
  const stop = tickByClock(ms, onProgress);
  return new Promise((r) => setTimeout(() => { stop(); r(); }, ms));
}

/** Play a real sound (e.g. an animal's call). Plays even when the guide's voice is off: it is part of the game, not the guide. */
export function playSound(id: ItemId | undefined): Promise<void> {
  const source = id ? REAL_SOUNDS[id] : undefined;
  if (source === undefined) return Promise.resolve();
  return playRecording(source, 3500);
}

/** Say a line, then play its sound (if any). */
export function sayThenSound(text: string, sound?: ItemId): Promise<void> {
  return speak(text).then(() => playSound(sound));
}

let player: AudioPlayer | null = null;
let finishPlayer: (() => void) | null = null;
let audioModeSet = false;

function stopPlayer(): void {
  const p = player;
  const finish = finishPlayer;
  player = null;
  finishPlayer = null;
  if (p) {
    try { p.pause(); p.remove(); } catch { /* already released */ }
  }
  finish?.();
}

function playRecording(source: number, estimate: number, onProgress?: SpeechProgress, rate = 1): Promise<void> {
  stopSpeaking();
  if (!audioModeSet) {
    audioModeSet = true;
    void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }
  return new Promise((resolve) => {
    let finished = false;
    let tick: ReturnType<typeof setInterval> | undefined;
    const done = () => {
      if (finished) return;
      finished = true;
      if (tick !== undefined) clearInterval(tick);
      sub?.remove();
      if (finishPlayer === done) finishPlayer = null;
      resolve();
    };
    let sub: { remove(): void } | undefined;
    try {
      const p = createAudioPlayer(source);
      player = p;
      finishPlayer = done;
      sub = p.addListener("playbackStatusUpdate", (s) => {
        if (!s.didJustFinish) return;
        if (player === p) stopPlayer(); // releases the player, then calls done()
        else done();
      });
      if (rate !== 1) p.setPlaybackRate(rate, "high");
      p.play();
      if (onProgress) {
        onProgress(0);
        tick = setInterval(() => {
          try {
            const length = p.duration;
            // `seconds`: where the clip is, for word timings measured on the clip itself (verse-timings.ts).
            if (length > 0) onProgress(Math.min(1, p.currentTime / length), p.currentTime);
          } catch { /* player already released */ }
        }, PROGRESS_EVERY_MS);
      }
    } catch {
      done();
      return;
    }
    // Safety net so a stuck player never freezes the game.
    setTimeout(() => { if (finishPlayer === done) stopPlayer(); else done(); }, estimate * 1.6 + 2000);
  });
}

export function stopSpeaking(): void {
  stopPlayer();
  Speech.stop();
}
