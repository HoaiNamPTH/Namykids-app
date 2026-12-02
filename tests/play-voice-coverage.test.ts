import { expect, it } from "vitest";
import { ALL_GAMES, spokenTitle } from "../src/play/catalog";
import { LANGUAGE_CONTENT } from "../src/play/content/language";
import { GROUP_CONTENT } from "../src/play/content/groups";
import { MATH_CONTENT } from "../src/play/content/math";
import { MERGED_CONTENT } from "../src/play/content/merged";
import { LETTER_CONTENT } from "../src/play/content/alphabet";
import { COMBINED_CONTENT } from "../src/play/content/combined";
import { WORLD_CONTENT } from "../src/play/content/world";
import { FAMILY_CONTENT } from "../src/play/content/family";
import { COLOR_ART_CONTENT } from "../src/play/content/colors-art";
import { LISTEN_CONTENT } from "../src/play/content/listening";
import { PAINT_PICTURES as PICTURES } from "../src/play/paint/pictures";
import { seeded } from "../src/play/engine/random";
import { AREAS } from "../src/play/areas";
import { STICKERS } from "../src/play/stickers";
import { LEVEL_NAMES } from "../src/play/engine/types";
import { RECORDED_LINES } from "../src/play/recorded-lines";
import { matchLine } from "../src/play/speech-lines";
import { NUMBER_WORDS as NUMBER_WORDS_T } from "../src/play/content/math";

// Nam 27/11/2026: every line the app can say must have a Vita recording (the web preview has no device voice).
it("has a recording for every line the app can say", () => {
  const out = new Map<string, string>();
  const add = (t: string | undefined, src: string) => { if (t && t.trim() && !out.has(t.trim())) out.set(t.trim(), src); };
  const all = { ...LANGUAGE_CONTENT, ...GROUP_CONTENT, ...MATH_CONTENT, ...MERGED_CONTENT, ...LISTEN_CONTENT, ...LETTER_CONTENT, ...COMBINED_CONTENT, ...WORLD_CONTENT, ...FAMILY_CONTENT, ...COLOR_ART_CONTENT };
  for (const g of ALL_GAMES) {
    add(g.intro, "intro"); add(g.title, "title");
    add(`${g.intro} Trò này sắp có nhé!`, "soon");
    add(`Trò ${spokenTitle(g.title)} cần bố mẹ mở thêm nhé. Con chơi các trò khác trước nha.`, "locked");
    add(`Con chơi xong mức Khó trò ${spokenTitle(g.title)} để nhận sticker này nhé.`, "album");
    const c = all[g.id]; if (!c) continue;
    for (const level of [0, 1, 2] as const) for (let s = 1; s <= 150; s++) {
      for (const r of c.rounds(level, seeded(s * 13 + level))) {
        add(r.prompt, "prompt:" + g.id);
        if (r.kind === "choose") for (const line of r.verse ?? []) add(line, "verse:" + g.id);
        if (r.kind === "match") { for (const e of Object.values(r.explain ?? {})) add(e.say, "explain:" + g.id); if (r.wrong) add(r.wrong, "wrong:" + g.id); }
        if (r.kind !== "match") add(r.praise, "praise:" + g.id);
        // A choose card is only ever said inside "Đúng rồi, …!" (ChooseBoard), never on its own.
        if (r.kind === "choose") for (const cd of r.cards) { add(`Đúng rồi, ${cd.say}!`, "right:" + g.id); add(cd.nope, "nope:" + g.id); }
        if (r.kind === "choose") for (const line of r.then ?? []) add(line, "then:" + g.id);
        if (r.kind === "flip") for (const cd of r.cards) add(cd.say, "say");
        if (r.kind === "fill") { for (const cd of r.tray) add(cd.say, "say"); for (const cl of r.cells) if ("fixed" in cl) add(cl.say, "say"); }
        if (r.kind === "scene") for (const m of r.marks) if (r.answers.includes(m.id)) add(`Đúng rồi, ${m.say}!`, "scene:" + g.id);
        if (r.kind === "sort") { for (const cd of r.cards) { add(cd.say, "say"); add(cd.placed, "sort:" + g.id); } for (const b of r.bins) add(b.say, "bin:" + g.id); }
        if (r.kind === "dots") for (let k = 2; k <= r.points.length; k++) add(NUMBER_WORDS_T[k], "dots:" + g.id);
        if (r.kind === "pop") for (const b of r.balloons) if (r.answers.includes(b.id)) add(`Đúng rồi, ${b.say}!`, "pop:" + g.id);
        if (r.kind === "match") {
          for (const cd of [...r.top, ...r.bottom]) add(cd.say, "say");
          for (const [a, b] of Object.entries(r.pairs)) {
            const top = r.top.find((x) => x.id === a), bot = r.bottom.find((x) => x.id === b);
            add(matchLine(top?.say ?? "", bot?.say ?? "", false), "match:" + g.id);
            add(matchLine(top?.say ?? "", bot?.say ?? "", true), "match:" + g.id);
          }
        }
      }
    }
  }
  for (const p of PICTURES) add(`${p.name}! Con chọn màu rồi chạm vào tranh để tô nhé.`, "paint");
  ["Đẹp quá! Con tô xong bức tranh rồi.", "Mình tô lại từ đầu nhé!"].forEach((t) => add(t, "paint"));
  for (const a of AREAS) { add(`${a.name} sắp có nhé!`, "area"); add(`${a.name}! Con chọn một trò để chơi nhé.`, "area"); }
  for (const s of STICKERS) add(s.praise, "sticker");
  for (const n of LEVEL_NAMES) add(`Mình chơi mức ${n} nhé!`, "level");
  for (let i = 1; i <= 30; i++) add(`Con có ${i} sticker rồi. Giỏi quá!`, "album");
  ["Chào con! Hôm nay mình khám phá gì nhỉ?", "Con chơi xong mức Khó của một trò để nhận sticker nhé!", "Chưa đúng rồi. Con thử lại nhé.",
   "Đúng cặp rồi!", "Chưa đúng đôi rồi. Con thử lại nhé.", "Chưa đúng chỗ rồi. Con thử lại nhé.", "Chưa đúng rồi. Con tìm số tiếp theo nhé.", "Giọng hướng dẫn đã bật.",
   "Giỏi quá! Con làm xong rồi!", "Tuyệt vời! Nami và Niko rất vui!", "Con giỏi lắm! Mình chơi tiếp nhé!", "Hoan hô con! Con làm rất tốt!",
   "Con chăm chỉ quá! Nami thương con lắm!", "Con nghe giỏi ghê! Niko vỗ tay nè!", "Xuất sắc! Con cố gắng lắm đó!", "Ôi, con làm được rồi! Cừ quá!"].forEach((t) => add(t, "fixed"));
  const missing = [...out].filter(([t]) => RECORDED_LINES[t] === undefined);
  expect(missing.map(([t, src]) => `${src}: ${t}`)).toEqual([]);
});
