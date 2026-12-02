import { ITEMS, type ItemId } from "../items";
import { pick, pickOne, shuffle } from "../engine/random";
import type { Card, Cell, ChooseRound, FillRound, GameContent, Level, Pic, Rng, SceneMark, SceneRound, SceneThing, StrokeId, TraceRound } from "../engine/types";
import { letterName } from "./letters";
import { LETTER_PACKS, listenLetterGame, matchBoard, soundsAlike } from "./language";
import { balloonRound } from "./math";
import { TRACE_GUIDES, TRACE_LEVELS, traceStrokes } from "./trace-letters";

/*
 * Thư mục "Chữ cái" (5–6 tuổi), plan 30/11/2026. Only the 29 single letters (no ch, nh, ng…), and the tone
 * mark is always shown already: the child picks letters, never tone marks.
 */

const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const letterSay = (l: string) => `chữ ${letterName(l)}`;
const glyphCard = (l: string, id: string = l): Card => ({ id, pic: { glyph: l }, say: letterSay(l) });

/* ---------- Chữ cái và tranh, gói 2 và 3 ---------- */

/** Letter, picture, the word, and the rest of the word after the first letter (for Khó). */
type LetterWord = { letter: string; item: ItemId; word: string; rest?: string };
const LETTER_WORDS_2: LetterWord[] = [
  { letter: "d", item: "watermelon", word: "dưa", rest: "ưa" }, { letter: "đ", item: "lamp", word: "đèn", rest: "èn" },
  { letter: "n", item: "grapes", word: "nho", rest: "ho" }, { letter: "s", item: "star", word: "sao", rest: "ao" },
  { letter: "x", item: "bicycle", word: "xe", rest: "e" }, { letter: "k", item: "scissors", word: "kéo", rest: "éo" },
  { letter: "r", item: "turtle", word: "rùa", rest: "ùa" },
];
const LETTER_WORDS_3: LetterWord[] = [
  { letter: "o", item: "bee", word: "ong", rest: "ng" }, { letter: "ô", item: "grandpa", word: "ông", rest: "ng" },
  { letter: "e", item: "baby", word: "em bé" }, { letter: "ê", item: "frog", word: "ếch" },
  { letter: "a", item: "tshirt", word: "áo" }, { letter: "p", item: "piano", word: "pi-a-nô" },
];

/** Picks n entries whose letters never sound alike (s/x, d/r share a board badly in the North). */
function pickDistinct(list: readonly LetterWord[], n: number, rng: Rng): LetterWord[] {
  const out: LetterWord[] = [];
  for (const w of shuffle(list, rng)) if (out.length < n && !out.some((o) => soundsAlike(o.letter, w.letter))) out.push(w);
  return out;
}

function letterPictureGame(words: readonly LetterWord[]): GameContent {
  return {
    rounds: (level, rng) => {
      const fillable = words.filter((w) => w.rest);
      if (level === 2 && fillable.length >= 2) {
        return pickDistinct(fillable, 2, rng).map((w): FillRound => {
          const others = pick([...new Set([...words.map((x) => x.letter), "o", "ô", "ơ", "a"])].filter((l) => l !== w.letter && !soundsAlike(l, w.letter)), 2, rng);
          return {
            kind: "fill",
            prompt: `Đây là ${name(w.item)}. ${cap(w.word)} bắt đầu bằng chữ gì? Con kéo chữ vào ô trống nhé.`,
            short: `${cap(w.word)}: chữ đầu?`,
            scene: { item: w.item },
            cells: [{ gap: w.letter }, { fixed: { glyph: w.rest ?? "" }, say: w.word }],
            tray: shuffle([w.letter, ...others].map((l) => glyphCard(l)), rng),
            praise: `Đúng rồi! ${cap(w.word)} bắt đầu bằng chữ ${letterName(w.letter)}.`,
          };
        });
      }
      const n = byLevel(level, [2, 3, 4] as const);
      return [0, 1].map(() => matchBoard("Con chạm một chữ, rồi chạm tranh bắt đầu bằng chữ đó nhé.", pickDistinct(words, n, rng).map((w) => [
        glyphCard(w.letter, `l-${w.letter}`),
        { id: `p-${w.letter}`, pic: { item: w.item }, say: w.word },
      ] as const), rng));
    },
  };
}

/* ---------- Bóng bay chữ cái: nửa đầu, nửa sau bảng chữ ---------- */

const FIRST_HALF = ["a", "ă", "â", "b", "c", "d", "đ", "e", "ê", "g", "h", "i", "k", "l", "m"];
const SECOND_HALF = ["n", "o", "ô", "ơ", "p", "q", "r", "s", "t", "u", "ư", "v", "x", "y"];
const TWINS = [["o", "ô", "ơ"], ["a", "ă", "â"], ["e", "ê"], ["u", "ư"], ["b", "d", "đ"], ["m", "n"], ["p", "q"], ["i", "l"]];

function balloonLetters(half: readonly string[]): GameContent {
  return {
    rounds: (level, rng) => pick(half, 3, rng).map((t) => {
      const ok = (l: string) => l !== t && !soundsAlike(l, t);
      const twins = (TWINS.find((g) => g.includes(t)) ?? []).filter(ok);
      const others = level === 2 ? [...twins, ...pick(half.filter((l) => ok(l) && !twins.includes(l)), 3, rng)] : pick(half.filter((l) => ok(l) && !twins.includes(l)), 3, rng);
      return balloonRound(level, rng, t, others, letterSay,
        `Con tìm các bóng có chữ ${letterName(t)} nhé.`, `Tìm chữ ${t}`, `Giỏi quá! Con bắt được hết bóng chữ ${letterName(t)} rồi.`);
    }),
  };
}

/* ---------- Chữ nào đội mũ? (o ô ơ, a ă â, e ê, u ư, d đ) ---------- */

type Mark = { from: string; to: string; how: string; mark: string; family: string[] };
const MARKS: Mark[] = [
  { from: "o", to: "ô", how: "đội mũ", mark: "cái mũ", family: ["o", "ô", "ơ"] },
  { from: "a", to: "â", how: "đội mũ", mark: "cái mũ", family: ["a", "ă", "â"] },
  { from: "e", to: "ê", how: "đội mũ", mark: "cái mũ", family: ["e", "ê"] },
  { from: "a", to: "ă", how: "đội mũ ngược", mark: "cái mũ ngược", family: ["a", "ă", "â"] },
  { from: "o", to: "ơ", how: "có thêm râu", mark: "cái râu", family: ["o", "ô", "ơ"] },
  { from: "u", to: "ư", how: "có thêm râu", mark: "cái râu", family: ["u", "ư"] },
  { from: "d", to: "đ", how: "có thêm gạch ngang", mark: "gạch ngang", family: ["d", "đ"] },
];
const ROUND_LETTERS = ["o", "ô", "ơ", "a", "ă", "â", "e", "ê", "u", "ư", "d", "đ", "c", "b"];

const chuDoiMu: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return pick(MARKS, 3, rng).map((m, i): ChooseRound => {
      // Khó: every other round goes backwards (ô without its hat is o).
      const back = level === 2 && i % 2 === 1;
      const shown = back ? m.to : m.from;
      const answer = back ? m.from : m.to;
      const near = m.family.filter((l) => l !== answer && (back || l !== m.from));
      const pool = [...near, ...(back ? [] : [m.from]), ...shuffle(ROUND_LETTERS.filter((l) => !m.family.includes(l)), rng)];
      const cards = shuffle([answer, ...pool.slice(0, n - 1)], rng).map((l) => glyphCard(l));
      return back
        ? { kind: "choose", prompt: `Đây là chữ ${letterName(shown)}. Chữ ${letterName(shown)} bỏ ${m.mark} đi thì thành chữ gì?`, short: `${shown} bỏ ${m.mark.replace(/^cái /, "")} thành gì?`,
          scene: { glyph: shown }, cards, answers: [answer], praise: `Đúng rồi! Chữ ${letterName(shown)} bỏ ${m.mark} đi là chữ ${letterName(answer)}.` }
        : { kind: "choose", prompt: `Đây là chữ ${letterName(shown)}. Chữ ${letterName(shown)} ${m.how} thì thành chữ gì? Con chạm vào chữ đó nhé.`, short: `${shown} ${m.how.replace("có thêm ", "thêm ").replace("gạch ngang", "gạch")} thành gì?`,
          scene: { glyph: shown }, cards, answers: [answer], praise: `Đúng rồi! Chữ ${letterName(shown)} ${m.how} là chữ ${letterName(answer)}.` };
    });
  },
};

/* ---------- Điền chữ còn thiếu: từ 2 chữ cái (x _ là xe) ---------- */

const TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
const toneOf = (s: string) => (s.normalize("NFD").match(TONES) ?? []).join("");
const bareOf = (s: string) => s.normalize("NFD").replace(TONES, "").normalize("NFC");
const withTone = (v: string, tone: string) => (v.normalize("NFD") + tone).normalize("NFC");

const TWO_LETTER: { item: ItemId; word: string }[] = [
  { item: "cow", word: "bò" }, { item: "fish", word: "cá" }, { item: "leaf", word: "lá" }, { item: "rooster", word: "gà" }, { item: "bicycle", word: "xe" },
  { item: "baby", word: "bé" }, { item: "tiger", word: "hổ" }, { item: "grandma", word: "bà" }, { item: "dad", word: "bố" }, { item: "mom", word: "mẹ" },
];
const CONSONANTS = ["b", "c", "l", "g", "x", "h", "m", "t", "n", "v"];
const VOWELS = ["a", "e", "o", "ô", "ơ", "u", "ê", "i"];
const LOOKS: string[][] = [["b", "d", "đ"], ["m", "n"], ["h", "k"], ["o", "ô", "ơ"], ["a", "ă", "â"], ["e", "ê"], ["l", "t"]];

const dienChuThieu: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return pick(TWO_LETTER, 3, rng).map((w, i): FillRound => {
      const [first, last] = [...w.word] as [string, string];
      // Dễ: always the first letter. Vừa, Khó: first or last.
      const gapAt = level === 0 ? 0 : (i + Math.floor(rng() * 2)) % 2;
      const tone = toneOf(last);
      const missing = gapAt === 0 ? first : last;
      const plain = gapAt === 0 ? first : bareOf(last);
      const family = level === 2 ? (LOOKS.find((g) => g.includes(plain)) ?? []).filter((l) => l !== plain) : [];
      const pool = (gapAt === 0 ? CONSONANTS : VOWELS).filter((l) => l !== plain && !family.includes(l) && !soundsAlike(l, plain));
      const others = [...family, ...shuffle(pool, rng)].slice(0, n - 1).map((l) => (gapAt === 0 ? l : withTone(l, tone)));
      const cells: Cell[] = gapAt === 0
        ? [{ gap: missing }, { fixed: { glyph: last }, say: w.word }]
        : [{ fixed: { glyph: first }, say: w.word }, { gap: missing }];
      return {
        kind: "fill",
        prompt: `Đây là ${name(w.item)}. Chữ ${w.word} còn thiếu chữ nào? Con kéo chữ vào ô trống nhé.`,
        short: "Còn thiếu chữ nào?",
        scene: { item: w.item },
        cells,
        tray: shuffle([missing, ...others].map((l) => ({ id: l, pic: { glyph: l }, say: letterSay(bareOf(l)) })), rng),
        praise: `Giỏi quá! Con viết đúng chữ ${w.word} rồi.`,
      };
    });
  },
};

/* ---------- Ghép nét thành chữ (o thêm nét sổ thành a) ---------- */

const STROKE_NAME: Record<StrokeId, string> = {
  "cong-tron": "nét cong tròn", "cong-trai": "nét cong hở phải", "so-ngan": "nét sổ thẳng ngắn", "so-dai": "nét sổ thẳng dài",
  "so-xuong": "nét sổ thẳng dài xuống dưới", moc: "nét móc", ngang: "nét ngang", "xien-phai": "nét xiên phải", "xien-trai": "nét xiên trái", cham: "dấu chấm",
};
type Part = { stroke: StrokeId } | { glyph: string };
type Recipe = { a: Part; b: Part; letter: string; near: string[] };
const RECIPES: Recipe[] = [
  { a: { stroke: "cong-tron" }, b: { stroke: "so-ngan" }, letter: "a", near: ["d", "q", "o", "b"] },
  { a: { stroke: "cong-tron" }, b: { stroke: "so-dai" }, letter: "d", near: ["a", "b", "q", "đ"] },
  { a: { stroke: "so-dai" }, b: { stroke: "cong-tron" }, letter: "b", near: ["d", "p", "đ", "l"] },
  { a: { stroke: "so-xuong" }, b: { stroke: "cong-tron" }, letter: "p", near: ["b", "q", "d", "o"] },
  { a: { stroke: "cong-tron" }, b: { stroke: "so-xuong" }, letter: "q", near: ["p", "d", "a", "g"] },
  { a: { stroke: "so-ngan" }, b: { stroke: "cham" }, letter: "i", near: ["l", "t", "u", "y"] },
  { a: { stroke: "so-dai" }, b: { stroke: "ngang" }, letter: "t", near: ["l", "i", "đ", "h"] },
  { a: { glyph: "d" }, b: { stroke: "ngang" }, letter: "đ", near: ["d", "b", "t", "a"] },
  { a: { stroke: "xien-trai" }, b: { stroke: "xien-phai" }, letter: "v", near: ["x", "y", "u", "r"] },
];
const partName = (p: Part) => ("stroke" in p ? STROKE_NAME[p.stroke] : letterSay(p.glyph));
const STROKE_SHORT: Partial<Record<StrokeId, string>> = {
  "cong-tron": "nét tròn", "so-ngan": "sổ ngắn", "so-dai": "sổ dài", "so-xuong": "sổ xuống", ngang: "nét ngang", "xien-phai": "xiên phải", "xien-trai": "xiên trái", cham: "chấm",
};
const partShort = (p: Part) => ("stroke" in p ? STROKE_SHORT[p.stroke] ?? "" : `chữ ${p.glyph}`);

const ghepNet: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return pick(RECIPES, 3, rng).map((r): FillRound => {
      // Dễ and Vừa: the wrong letters look different; Khó: they look alike (b, d, p, q).
      const others = level === 2 ? r.near.slice(0, n - 1) : pick(["o", "e", "h", "m", "x", "s", "c", "u"].filter((l) => l !== r.letter), n - 1, rng);
      return {
        kind: "fill",
        prompt: `Con ghép ${partName(r.a)} với ${partName(r.b)}. Thành chữ gì nhỉ? Con kéo chữ vào ô trống nhé.`,
        short: `${cap(partShort(r.a))} + ${partShort(r.b)} = ?`,
        cells: [
          { fixed: r.a as Pic, say: partName(r.a) }, { fixed: { sign: "+" } },
          { fixed: r.b as Pic, say: partName(r.b) }, { fixed: { sign: "=" } }, { gap: r.letter },
        ],
        tray: shuffle([r.letter, ...others].map((l) => glyphCard(l)), rng),
        praise: `Đúng rồi! ${cap(partName(r.a))} với ${partName(r.b)} thành chữ ${letterName(r.letter)}.`,
      };
    });
  },
};

/* ---------- Chữ nào khác nhóm? (o, ô, ơ, b: tìm ra b) ---------- */

const FAMILIES = [["o", "ô", "ơ"], ["a", "ă", "â"], ["e", "ê"], ["u", "ư"], ["d", "đ"]];
const STRAIGHT = ["l", "t", "i", "k", "v", "x", "h"];

const chuKhacNhom: GameContent = {
  rounds: (level, rng) => {
    const same = byLevel(level, [2, 3, 3] as const);
    return pick(FAMILIES, 3, rng).map((fam): ChooseRound => {
      const members = Array.from({ length: same }, (_, i) => fam[i % fam.length] ?? fam[0] ?? "o");
      // Dễ and Vừa: the odd one is a straight letter. Khó: a round letter from another family.
      const odd = level === 2 ? pickOne(FAMILIES.filter((f) => f !== fam).flat(), rng) : pickOne(STRAIGHT, rng);
      const cards = shuffle([...members.map((l, i) => glyphCard(l, `m${i}-${l}`)), glyphCard(odd, `odd-${odd}`)], rng);
      return {
        kind: "choose",
        prompt: "Có một chữ không cùng nhóm. Con tìm chữ ấy nhé.",
        short: "Chữ nào khác nhóm?",
        cards,
        answers: [`odd-${odd}`],
        praise: `Đúng rồi! Chữ ${letterName(odd)} không cùng nhóm với các bạn.`,
      };
    });
  },
};

/* ---------- Tô chữ theo nét ---------- */

/** One letter to trace, in the three kinds of writing. */
export function traceRound(l: string, level: Level): TraceRound {
  return {
    kind: "trace",
    prompt: `Mình tô chữ ${letterName(l)} nhé. Con đặt ngón tay vào chấm xanh, rồi đi theo mũi tên.`,
    short: `Tô chữ ${l}`,
    letter: l,
    strokes: traceStrokes(l, "lower"),
    styles: {
      lower: { letter: l, strokes: traceStrokes(l, "lower"), guides: TRACE_GUIDES.lower },
      upper: { letter: l.toUpperCase(), strokes: traceStrokes(l, "upper"), guides: TRACE_GUIDES.upper },
      cursive: { letter: l, strokes: traceStrokes(l, "cursive"), guides: TRACE_GUIDES.cursive },
    },
    tolerance: byLevel(level, [16, 12, 9] as const),
    arrows: level < 2,
    praise: `Giỏi quá! Con tô xong chữ ${letterName(l)} rồi.`,
  };
}

/** Nam 02/12/2026: one game, all 29 letters (easier ones at Dễ), each in the three kinds of writing.
 *  This is the "Tô ngẫu nhiên" play; the letter board (screens/LetterBoard) traces one chosen letter. */
const toChu: GameContent = {
  rounds: (level, rng) => pick(TRACE_LEVELS[level] ?? [], 4, rng).map((l) => traceRound(l, level)),
};

/** The game for one letter picked on the board. */
export const traceOne = (l: string): GameContent => ({ rounds: (level) => [traceRound(l, level)] });

/* ---------- Tìm chữ trong tranh lớn ---------- */

/*
 * Until Nam draws the two big Soft CGI scenes (chợ quê, sân trường mầm non), each scene is put together
 * from the existing pictures on a sky-and-ground background. Letters sit in fixed free spots.
 */
type Scene = { sky: string; ground: string; things: SceneThing[]; spots: [number, number][] };
const SCENES: Scene[] = [
  { // sân trường mầm non
    sky: "#CFEAFF", ground: "#A6DC8E",
    things: [
      { item: "school", x: 24, y: 46, size: 34 }, { item: "tree", x: 80, y: 44, size: 30 }, { item: "sun", x: 90, y: 14, size: 13 },
      { item: "cloud", x: 46, y: 13, size: 14 }, { item: "kite", x: 62, y: 20, size: 11 }, { item: "ball", x: 44, y: 82, size: 11 },
      { item: "bicycle", x: 66, y: 80, size: 17 }, { item: "flower", x: 8, y: 86, size: 9 }, { item: "bird", x: 30, y: 13, size: 8 },
    ],
    spots: [[16, 20], [54, 33], [72, 8], [40, 50], [58, 58], [94, 62], [22, 76], [32, 92], [86, 88], [46, 64], [74, 62], [56, 94]],
  },
  { // chợ quê
    sky: "#FFE9C7", ground: "#E9C58B",
    things: [
      { item: "house", x: 18, y: 36, size: 30 }, { item: "umbrella", x: 56, y: 40, size: 26 }, { item: "cloud", x: 82, y: 12, size: 13 },
      { item: "watermelon", x: 14, y: 78, size: 15 }, { item: "banana", x: 32, y: 84, size: 11 }, { item: "grapes", x: 48, y: 74, size: 11 },
      { item: "orange", x: 62, y: 86, size: 9 }, { item: "fish", x: 77, y: 78, size: 13 }, { item: "rooster", x: 90, y: 58, size: 15 },
    ],
    spots: [[18, 8], [38, 12], [64, 14], [36, 44], [76, 38], [92, 32], [26, 62], [68, 60], [40, 94], [88, 92], [6, 58], [54, 60]],
  },
];
const FIND_LETTERS = ["a", "o", "b", "m", "e", "h", "t", "l", "c", "v", "s", "n"];
const INK = ["#E2622B", "#1D6FF2", "#D2427A", "#1E9A5C", "#7A4FD8", "#C28A00"];

const timChuTrongTranh: GameContent = {
  rounds: (level, rng) => {
    const [targets, decoys, size] = byLevel(level, [[2, 3, 11], [3, 5, 9], [3, 7, 7.5]] as const);
    return pick(FIND_LETTERS, 3, rng).map((t, r): SceneRound => {
      const scene = SCENES[r % SCENES.length] ?? (SCENES[0] as Scene);
      const twins = (TWINS.find((g) => g.includes(t)) ?? []).filter((l) => l !== t);
      const decoyLetters = [...(level === 2 ? twins : []), ...shuffle(FIND_LETTERS.filter((l) => l !== t && !twins.includes(l)), rng)].slice(0, decoys);
      const labels = [...Array<string>(targets).fill(t), ...decoyLetters];
      const spots = pick(scene.spots, labels.length, rng);
      const marks: SceneMark[] = labels.map((label, i) => {
        const [x, y] = spots[i] ?? [50, 50];
        return { id: `${label}-${i}`, label, x, y, size, tilt: Math.round((rng() - 0.5) * 40), color: INK[Math.floor(rng() * INK.length)] ?? "#E2622B", say: letterSay(label) };
      });
      return {
        kind: "scene",
        prompt: `Trong tranh có giấu chữ ${letterName(t)}. Con tìm hết các chữ ${letterName(t)} nhé.`,
        short: `Tìm chữ ${t}`,
        sky: scene.sky, ground: scene.ground, things: scene.things, marks,
        answers: marks.filter((m) => m.label === t).map((m) => m.id),
        praise: `Giỏi quá! Con tìm được hết chữ ${letterName(t)} rồi.`,
      };
    });
  },
};

/* ---------- registry ---------- */


export const LETTER_CONTENT: Record<string, GameContent> = {
  "nghe-chon-chu-2": listenLetterGame(LETTER_PACKS[1] ?? []),
  "nghe-chon-chu-3": listenLetterGame(LETTER_PACKS[2] ?? []),
  "chu-va-tranh-2": letterPictureGame(LETTER_WORDS_2),
  "chu-va-tranh-3": letterPictureGame(LETTER_WORDS_3),
  "bong-bay-chu": balloonLetters(FIRST_HALF),
  "bong-bay-chu-2": balloonLetters(SECOND_HALF),
  "chu-doi-mu": chuDoiMu,
  "dien-chu-thieu": dienChuThieu,
  "ghep-net": ghepNet,
  "chu-khac-nhom": chuKhacNhom,
  "to-chu": toChu,
  "tim-chu-trong-tranh": timChuTrongTranh,
};
