/**
 * When each word starts (seconds into Vita's clip) for the đồng dao lines, measured on the clips
 * themselves with ElevenLabs forced alignment (scripts/align-verses.mjs). Lines not listed here use
 * the even-beat estimate in verse-words.ts. Regenerate after re-recording a line.
 */
export const VERSE_TIMINGS: Readonly<Record<string, readonly number[]>> = {};
