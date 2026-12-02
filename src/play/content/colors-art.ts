import { COLOR_LEVELS, COLORS, type ColorId } from "../colors";
import { ITEMS, type ItemId } from "../items";
import { pick, shuffle } from "../engine/random";
import type { ChooseRound, DotsRound, FlipCard, FlipRound, GameContent, Level, PuzzleRound, Round } from "../engine/types";
import { GROUP_CONTENT, LOOKS } from "./groups";
import { MATH_CONTENT } from "./math";

/*
 * Plan 30/11/2026, folder 6 "Màu sắc và nghệ thuật" (Màu sắc + Nghệ thuật & sáng tạo). Nam 01/12/2026: one game per
 * kind of play, levels Dễ/Vừa/Khó, about 4 questions a play, every answer explained (key words in red on screen).
 */

const ROUNDS = 4;
const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];

/** The explanation for a round that has none: the right answer(s) for a choice, the finished row for a fill. */
function explain(r: Round): Round {
  if ("why" in r && r.why) return r;
  if (r.kind === "choose") return { ...r, why: `Đúng rồi: *${r.cards.filter((c) => r.answers.includes(c.id)).map((c) => c.say).join(", ")}*` };
  if (r.kind === "fill") {
    const parts = r.cells.map((c) => ("gap" in c ? `*${r.tray.find((t) => t.id === c.gap)?.say ?? ""}*` : "sign" in c.fixed ? c.fixed.sign : c.say ?? ""));
    return { ...r, why: cap(parts.join(" ")) };
  }
  return r;
}
/** About four questions a play, each explained: plays the game twice and keeps four different questions. */
function four(id: string, source: Record<string, GameContent> = GROUP_CONTENT): GameContent {
  return {
    rounds: (level, rng) => {
      const c = source[id];
      if (!c) return [];
      const seen = new Set<string>();
      const out: Round[] = [];
      for (const r of [...c.rounds(level, rng), ...c.rounds(level, rng)]) {
        const key = JSON.stringify(r.kind === "choose" ? r.answers : r.prompt + (r.kind === "fill" ? r.cells.length + JSON.stringify(r.tray.map((t) => t.id).sort()) : ""));
        if (!seen.has(key) && out.length < ROUNDS) { seen.add(key); out.push(explain(r)); }
      }
      return out;
    },
  };
}

/* ---------- Nhạc cụ tên gì? (4 questions, explained) ---------- */

const INSTRUMENTS_EASY: ItemId[] = ["drum", "guitar", "piano", "trumpet"];
const INSTRUMENTS_ALL: ItemId[] = [...INSTRUMENTS_EASY, "flute", "maracas", "violin"];
const HOW_PLAYED: Partial<Record<ItemId, string>> = {
  drum: "gõ", guitar: "gảy dây", piano: "bấm phím", trumpet: "thổi", flute: "thổi", maracas: "lắc", violin: "kéo dây",
};
const nhacCu: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const pool = level === 0 ? INSTRUMENTS_EASY : INSTRUMENTS_ALL;
    // Khó: Vita stays quiet about the name; the instrument's real sound plays and the child picks it.
    const byEar = level === 2;
    return pick(pool, ROUNDS, rng).map((t): ChooseRound => ({
      kind: "choose",
      ...(byEar
        ? { prompt: "Con nghe nhé. Nhạc cụ nào kêu thế nhỉ?", short: "Nhạc cụ nào kêu thế?", sound: t }
        : { prompt: `${cap(name(t))} đâu nhỉ? Con chạm vào ${name(t)} nhé.`, short: `${cap(name(t))} đâu?` }),
      cards: shuffle([t, ...pick(pool.filter((p) => p !== t), choices - 1, rng)], rng).map((id) => ({ id, pic: { item: id }, say: name(id) })),
      answers: [t],
      praise: `Đúng rồi! Đây là ${name(t)}.`,
      why: `*${cap(name(t))}*: bé ${HOW_PLAYED[t] ?? "chơi"} để có tiếng nhạc`,
    }));
  },
};

/* ---------- Lật thẻ màu (new) ---------- */

const latTheMau: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    const pool = (COLOR_LEVELS[level] ?? []).filter((c) => level < 2 || LOOKS[c]?.length);
    return [0, 1].map((): FlipRound => {
      const colors = pick(pool, n, rng) as ColorId[];
      // Khó: a colour finds a thing of that colour, not the same bead.
      const cards = colors.flatMap((c): FlipCard[] => {
        const bead: FlipCard = { id: `${c}-1`, pic: { color: c }, say: COLORS[c].name, pair: c };
        const thing = level === 2 ? (pick(LOOKS[c] ?? [], 1, rng)[0] as ItemId | undefined) : undefined;
        return [bead, thing ? { id: `${c}-2`, pic: { item: thing }, say: name(thing), pair: c } : { ...bead, id: `${c}-2` }];
      });
      return {
        kind: "flip",
        prompt: level === 2 ? "Con lật hai thẻ. Một màu và một đồ vật cùng màu thì thẻ được giữ lại nhé." : "Con lật hai thẻ. Nếu cùng màu thì thẻ được giữ lại nhé.",
        short: level === 2 ? "Lật tìm màu và đồ vật" : "Lật tìm hai thẻ cùng màu",
        cards: shuffle(cards, rng),
        praise: "Giỏi quá! Con tìm đủ các cặp màu rồi.",
      };
    });
  },
};

/* ---------- Ghép mảnh tranh (new) ---------- */

const PUZZLE: ItemId[] = ["apple", "cat", "car", "house", "fish", "teddy", "elephant", "sunflower", "bus", "duck"];
const TINTS = ["#FFF4D6", "#E3F1FF", "#FDE3EF", "#E3F6E6", "#EFE6FF"];
const ghepManh: GameContent = {
  rounds: (level, rng) => {
    const [rows, cols] = byLevel(level, [[1, 2], [2, 2], [2, 3]] as const);
    return pick(PUZZLE, 3, rng).map((item, i): PuzzleRound => ({
      kind: "puzzle",
      prompt: `Con ghép ${["", "", "hai", "", "bốn", "", "sáu"][rows * cols]} mảnh lại thành bức tranh nhé.`,
      short: `Ghép ${rows * cols} mảnh tranh`,
      item, rows, cols,
      tint: TINTS[i % TINTS.length] ?? "#FFF4D6",
      praise: `Giỏi quá! Con ghép xong ${name(item)} rồi.`,
      why: `Đây là *${name(item)}*`,
    }));
  },
};

/* ---------- Nối chấm thành hình (new, 5–6 tuổi, also counting) ---------- */

type Shape = { item: ItemId; points: [number, number][] };
const SHAPES: readonly (readonly Shape[])[] = [
  [ // Dễ: 4 or 5 dots
    { item: "kite", points: [[50, 8], [86, 45], [50, 92], [14, 45]] },
    { item: "boat", points: [[10, 55], [90, 55], [74, 86], [26, 86]] },
    { item: "house", points: [[22, 90], [22, 46], [50, 12], [78, 46], [78, 90]] },
  ],
  [ // Vừa: 6 to 8 dots
    { item: "heart", points: [[50, 88], [16, 56], [10, 32], [26, 14], [50, 26], [74, 14], [90, 32], [84, 56]] },
    { item: "umbrella", points: [[8, 52], [20, 28], [50, 12], [80, 28], [92, 52], [50, 52]] },
    { item: "cup", points: [[20, 20], [80, 20], [74, 86], [26, 86]] },
  ],
  [ // Khó: 9 or 10 dots
    { item: "star", points: [[50, 6], [61, 38], [95, 38], [68, 58], [78, 92], [50, 72], [22, 92], [32, 58], [5, 38], [39, 38]] },
    { item: "fish", points: [[8, 50], [28, 26], [56, 20], [78, 38], [94, 18], [94, 82], [78, 62], [56, 80], [28, 74]] },
  ],
];
const noiCham: GameContent = {
  rounds: (level, rng) => shuffle(SHAPES[level] ?? [], rng).slice(0, 3).map((s): DotsRound => ({
    kind: "dots",
    prompt: `Con nối các chấm theo số, từ một đến ${["", "", "", "", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"][s.points.length]} nhé. Xem ra hình gì nào!`,
    short: `Nối chấm 1 đến ${s.points.length}`,
    item: s.item,
    points: s.points,
    praise: `Giỏi quá! Con nối xong rồi, đó là ${name(s.item)}.`,
    why: `Nối xong: *${name(s.item)}*`,
  })),
};

export const COLOR_ART_CONTENT: Record<string, GameContent> = {
  "cham-dung-mau": four("cham-dung-mau"),
  "tim-do-cung-mau": four("tim-do-cung-mau"),
  "pha-mau": four("pha-mau"),
  "bong-bay-mau": four("bong-bay-mau", MATH_CONTENT),
  "nhac-cu": nhacCu,
  "lat-the-mau": latTheMau,
  "ghep-manh": ghepManh,
  "noi-cham": noiCham,
};
