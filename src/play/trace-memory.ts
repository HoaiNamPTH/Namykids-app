import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

/*
 * Tô chữ (Nam 02/12/2026): the kind of letters the child picked, and the letters already traced
 * (a green tick on the letter board). Kept on the device; per letter, whatever the kind of writing.
 */
export type TraceStyle = "lower" | "upper" | "cursive";
type State = { style: TraceStyle; traced: string[] };

const KEY = "namykids.play.trace.v1";
let state: State = { style: "lower", traced: [] };
let loaded = false;
const listeners = new Set<(s: State) => void>();
const emit = () => { listeners.forEach((fn) => fn(state)); void AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => undefined); };

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) state = { ...state, ...JSON.parse(raw) as Partial<State> };
  } catch {
    // Storage can be unavailable (private browsing); the board still works for this session.
  }
  listeners.forEach((fn) => fn(state));
}

export const traceStyle = (): TraceStyle => state.style;
export function setTraceStyle(style: TraceStyle): void { if (state.style !== style) { state = { ...state, style }; emit(); } }
export function markTraced(letter: string): void {
  if (!state.traced.includes(letter)) { state = { ...state, traced: [...state.traced, letter] }; emit(); }
}

export function useTraceMemory(): State {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    void load();
    return () => { listeners.delete(setS); };
  }, []);
  return s;
}
