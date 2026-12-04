// Measures when each word starts in Vita's đồng dao clips (ElevenLabs forced alignment) and writes
// src/play/verse-timings.ts, so the word on screen lights up exactly when Vita says it.
//
// Run from the project folder:  ELEVENLABS_API_KEY=... node scripts/align-verses.mjs
// The key is only read from the environment and never written anywhere.
/* global fetch, FormData, Blob -- Node 18+ globals */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error("Set ELEVENLABS_API_KEY first."); process.exit(1); }

// Every rhyme line in the đồng dao game: the string arrays such as `const CON_MEO = ["…", "…"];`.
const source = readFileSync("src/play/content/listening.ts", "utf8");
const lines = [...source.matchAll(/const [A-Z_]+ = (\[".*?"\]);/g)].flatMap((m) => JSON.parse(m[1]));
const words = (t) => t.split(/\s+/).filter(Boolean);
const clip = (t) => `src/assets/audio/vita-v3/l_${createHash("sha1").update(t.normalize("NFC")).digest("hex").slice(0, 10)}.mp3`;

const out = {};
for (const line of lines) {
  const text = line.trim().normalize("NFC");
  const form = new FormData();
  form.append("file", new Blob([readFileSync(clip(text))], { type: "audio/mpeg" }), "line.mp3");
  form.append("text", text);
  const res = await fetch("https://api.elevenlabs.io/v1/forced-alignment", { method: "POST", headers: { "xi-api-key": key }, body: form });
  if (!res.ok) { console.error(`skip (${res.status}): ${text}`, (await res.text()).slice(0, 200)); continue; }
  const got = (await res.json()).words.filter((w) => /\p{L}/u.test(w.text));
  if (got.length !== words(text).length) { console.error(`skip (${got.length} words found): ${text}`); continue; }
  out[text] = got.map((w) => Math.round(w.start * 1000) / 1000);
  console.log(text, out[text].join(" "));
}

const body = Object.entries(out).map(([t, s]) => `  ${JSON.stringify(t)}: [${s.join(", ")}],`).join("\n");
writeFileSync("src/play/verse-timings.ts", `/**
 * When each word starts (seconds into Vita's clip) for the đồng dao lines, measured on the clips
 * themselves with ElevenLabs forced alignment (scripts/align-verses.mjs). Lines not listed here use
 * the even-beat estimate in verse-words.ts. Regenerate after re-recording a line.
 */
export const VERSE_TIMINGS: Readonly<Record<string, readonly number[]>> = {
${body}
};
`);
console.log(`${Object.keys(out).length} of ${lines.length} lines written to src/play/verse-timings.ts`);
