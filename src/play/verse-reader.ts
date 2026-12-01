import type { Round } from "./engine/types";
import { sayThenSound, speak, speechGeneration } from "./voice";

/** Which verse line Nami is reading now (-1: none), for the board to light it up. */
let current = -1;
const listeners = new Set<(line: number) => void>();
function setLine(i: number): void {
  current = i;
  listeners.forEach((fn) => fn(i));
}
export function onVerseLine(fn: (line: number) => void): () => void {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

/** Read a rhyme line by line, then ask the question. Stops quietly if anything else is said meanwhile. */
export async function readVerse(lines: readonly string[], ask: string): Promise<void> {
  for (let i = 0; i < lines.length; i++) {
    setLine(i);
    const line = lines[i] ?? "";
    const before = speechGeneration();
    await speak(line);
    if (speechGeneration() !== before + 1) { if (current === i) setLine(-1); return; }
  }
  setLine(-1);
  await speak(ask);
}

/** Say a round's instruction: a rhyme round reads the rhyme first. */
export function sayRound(round: Round): Promise<void> {
  if (round.kind === "choose" && round.verse) return readVerse(round.verse, round.prompt);
  return sayThenSound(round.prompt, round.kind === "choose" ? round.sound : undefined);
}
