import type { Round } from "./engine/types";
import { RECORDED_LINES } from "./recorded-lines";
import { rateOf, verseSpeed } from "./verse-speed";
import { VERSE_TIMINGS } from "./verse-timings";
import { verseWords, wordAtTime } from "./verse-words";
import { sayThenSound, speak, speechGeneration } from "./voice";

/**
 * Nam 04/12/2026, how a rhyme is shown: first its name, then big words that appear part by part as Vita
 * reads them (the word being read changes colour), and only when the reading is over the whole rhyme
 * with the question and the pictures.
 *
 * `title`: the name is on screen. `reading`: Vita is on `line`, `word`. `done`: the whole rhyme, then the question.
 * `verse` tells the board which rhyme this is about, so a late event from the last round is ignored.
 */
export type VersePlace = { verse: readonly string[] | null; stage: "title" | "reading" | "done"; line: number; word: number };
const NOWHERE: VersePlace = { verse: null, stage: "done", line: -1, word: -1 };

let current: VersePlace = NOWHERE;
const listeners = new Set<(place: VersePlace) => void>();
function setPlace(place: VersePlace): void {
  if (place.verse === current.verse && place.stage === current.stage && place.line === current.line && place.word === current.word) return;
  current = place;
  listeners.forEach((fn) => fn(place));
}
export function onVersePlace(fn: (place: VersePlace) => void): () => void {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

/** How long the name stays alone on screen when Vita has no recording of it. */
const TITLE_MS = 1200;

/**
 * Read a rhyme: its name, then line by line at the chosen speed, lighting each word as it is said;
 * then show it all and ask the question. Stops quietly if anything else is said meanwhile.
 */
export async function readVerse(lines: readonly string[], ask: string, title?: string): Promise<void> {
  const rate = rateOf(verseSpeed());
  if (title) {
    setPlace({ verse: lines, stage: "title", line: -1, word: -1 });
    const before = speechGeneration();
    if (RECORDED_LINES[title] !== undefined) await speak(title, undefined, rate);
    else await new Promise((r) => setTimeout(r, TITLE_MS));
    if (speechGeneration() !== before + (RECORDED_LINES[title] !== undefined ? 1 : 0)) return;
  }
  for (let i = 0; i < lines.length; i++) {
    const words = verseWords(lines[i] ?? "");
    const starts = VERSE_TIMINGS[(lines[i] ?? "").trim()];
    setPlace({ verse: lines, stage: "reading", line: i, word: 0 });
    const before = speechGeneration();
    let spoken = true;
    await speak(lines[i] ?? "", (fraction, seconds) => {
      // A later line from someone else replaces this one: stop following it.
      if (speechGeneration() !== before + 1) { spoken = false; return; }
      setPlace({ verse: lines, stage: "reading", line: i, word: wordAtTime(words, fraction, seconds, starts) });
    }, rate);
    if (!spoken || speechGeneration() !== before + 1) return;
  }
  setPlace({ verse: lines, stage: "done", line: -1, word: -1 });
  await speak(ask);
}

/** Say a round's instruction: a rhyme round reads the rhyme first. */
export function sayRound(round: Round): Promise<void> {
  if (round.kind === "choose" && round.verse) return readVerse(round.verse, round.prompt, round.verseTitle);
  return sayThenSound(round.prompt, round.kind === "choose" ? round.sound : undefined);
}

/** Nam 04/12/2026: a rhyme appears two lines at a time (one couplet), so the words can be big. */
export const VERSE_PART = 2;
export const partOf = (line: number) => Math.floor(Math.max(0, line) / VERSE_PART);
