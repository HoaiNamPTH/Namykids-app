import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

/**
 * Nam 04/12/2026: đồng dao can be read "Chậm" (turtle) or "Bình thường" (rabbit), so a child can follow
 * each word. Only the rhyme itself is slowed; the question after it is said as usual. Kept on the device.
 */
export type VerseSpeed = "slow" | "normal";
/** Three quarters of the normal speed: slow enough to follow, still sounds like speech. */
export const SLOW_RATE = 0.75;
export const rateOf = (speed: VerseSpeed): number => (speed === "slow" ? SLOW_RATE : 1);

const KEY = "namykids.verse.speed.v1";
let speed: VerseSpeed = "normal";
let loaded = false;
const listeners = new Set<(s: VerseSpeed) => void>();

async function load(): Promise<void> {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw === "slow" || raw === "normal") speed = raw;
  } catch { /* storage unavailable: normal speed for this session */ }
  listeners.forEach((fn) => fn(speed));
}

export function verseSpeed(): VerseSpeed { return speed; }

export function setVerseSpeed(next: VerseSpeed): void {
  speed = next;
  listeners.forEach((fn) => fn(speed));
  void AsyncStorage.setItem(KEY, next).catch(() => undefined);
}

export function useVerseSpeed(): VerseSpeed {
  const [s, set] = useState(speed);
  useEffect(() => {
    listeners.add(set);
    void load();
    set(speed);
    return () => { listeners.delete(set); };
  }, []);
  return s;
}
