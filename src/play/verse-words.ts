/*
 * Nam 04/12/2026: in "Nghe đồng dao" the word Vita is saying lights up, not only the line.
 * The recordings carry no word timings, so the word is worked out from how far the clip has played.
 * Vietnamese words are one syllable each and folk rhymes keep an even beat, so each word gets an
 * equal share of the clip, plus a little extra after a comma or full stop where Vita pauses.
 */

/** The words of one rhyme line, as shown on screen (punctuation stays on its word). */
export function verseWords(line: string): string[] {
  return line.split(/\s+/).filter((w) => w.length > 0);
}

/** Share of a clip that is silence before the first word and after the last one. */
const LEAD_IN = 0.06;
const TAIL = 0.08;
/** A word followed by a pause takes this much more time than a plain word. */
const PAUSE_WEIGHT = 0.5;

/**
 * Which word is being said when `fraction` (0 to 1) of the line's clip has played.
 * Returns -1 for an empty line; otherwise always a valid word index.
 */
export function wordAt(words: readonly string[], fraction: number): number {
  if (words.length === 0) return -1;
  const f = (fraction - LEAD_IN) / (1 - LEAD_IN - TAIL);
  if (!(f > 0)) return 0;
  const weights = words.map((w) => 1 + (/[,.;:!?…]$/.test(w) ? PAUSE_WEIGHT : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let reached = 0;
  for (let i = 0; i < words.length; i++) {
    reached += weights[i] ?? 0;
    if (f * total < reached) return i;
  }
  return words.length - 1;
}

/**
 * Nam 04/12/2026: the word must light up exactly when Vita says it. Where a line has measured word
 * start times (seconds into its clip, see verse-timings.ts), they are used; otherwise the estimate above.
 */
export function wordAtTime(words: readonly string[], fraction: number, seconds: number | undefined, starts: readonly number[] | undefined): number {
  if (!starts || starts.length !== words.length || seconds === undefined || !(seconds >= 0)) return wordAt(words, fraction);
  let at = 0;
  for (let i = 0; i < starts.length; i++) if (seconds >= (starts[i] ?? Infinity)) at = i;
  return at;
}
