import type { Round } from "./engine/types";
import { sayThenSound, speak, speechGeneration } from "./voice";
import { verseWords, wordAt } from "./verse-words";

/** Where Nami is in the rhyme: the line (-1: none) and the word in that line (-1: none), for the board to light up. */
export type VersePlace = { line: number; word: number };
const NOWHERE: VersePlace = { line: -1, word: -1 };

let current: VersePlace = NOWHERE;
const listeners = new Set<(place: VersePlace) => void>();
function setPlace(place: VersePlace): void {
  if (place.line === current.line && place.word === current.word) return;
  current = place;
  listeners.forEach((fn) => fn(place));
}
export function onVersePlace(fn: (place: VersePlace) => void): () => void {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

/** Read a rhyme line by line, lighting each word as it is said, then ask the question. Stops quietly if anything else is said meanwhile. */
export async function readVerse(lines: readonly string[], ask: string): Promise<void> {
  for (let i = 0; i < lines.length; i++) {
    const words = verseWords(lines[i] ?? "");
    setPlace({ line: i, word: 0 });
    const before = speechGeneration();
    let spoken = true;
    await speak(lines[i] ?? "", (fraction) => {
      // A later line from someone else replaces this one: stop following it.
      if (speechGeneration() !== before + 1) { spoken = false; return; }
      setPlace({ line: i, word: wordAt(words, fraction) });
    });
    if (!spoken || speechGeneration() !== before + 1) { if (current.line === i) setPlace(NOWHERE); return; }
  }
  setPlace(NOWHERE);
  await speak(ask);
}

/** Say a round's instruction: a rhyme round reads the rhyme first. */
export function sayRound(round: Round): Promise<void> {
  if (round.kind === "choose" && round.verse) return readVerse(round.verse, round.prompt);
  return sayThenSound(round.prompt, round.kind === "choose" ? round.sound : undefined);
}
