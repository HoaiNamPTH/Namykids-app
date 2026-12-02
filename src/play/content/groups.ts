import { COLOR_LEVELS, COLORS, type ColorId } from "../colors";
import { ITEMS, type ItemId } from "../items";
import { pick, pickOne, shuffle } from "../engine/random";
import type { Card, Cell, ChooseRound, FillRound, FlipCard, FlipRound, GameContent, Level, MatchRound, Pic, Rng } from "../engine/types";

/*
 * Games for the three groups that opened after the Language area: Màu sắc, Gia đình,
 * Nghệ thuật & sáng tạo. Every game is content run by an existing template (choose, match,
 * fill, sequence, flip); no new engine.
 */

const name = (id: ItemId) => ITEMS[id].name;
const cname = (c: ColorId) => COLORS[c].name;
/** "màu đỏ" -> "đỏ" */
const bareColor = (c: ColorId) => cname(c).replace(/^màu /, "");
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const itemCard = (id: ItemId, key: string = id): Card => ({ id: key, pic: { item: id }, say: name(id) });
const colorCard = (c: ColorId, key: string = c): Card => ({ id: key, pic: { color: c }, say: cname(c) });

function matchBoard(prompt: string, pairs: readonly (readonly [Card, Card])[], rng: Rng): MatchRound {
  return { kind: "match", prompt, top: pairs.map(([a]) => a), bottom: shuffle(pairs.map(([, b]) => b), rng), pairs: Object.fromEntries(pairs.map(([a, b]) => [a.id, b.id])) };
}

/* ======================= MÀU SẮC ======================= */

/** Pictures whose drawn colour is clearly the named colour (checked one by one against the image). */
export const LOOKS: Partial<Record<ColorId, ItemId[]>> = {
  do: ["apple", "strawberry", "tomato", "cherries"],
  vang: ["banana", "chick", "lemon", "corn"],
  "xanh-la": ["leaf", "frog", "broccoli", "cucumber"],
  "xanh-duong": ["droplet", "whale", "cap", "bluebook"],
  cam: ["carrot", "tangerine", "orange"],
  tim: ["grapes", "eggplant", "umbrella"],
  hong: ["pig", "flamingo", "blossom"],
  nau: ["bear", "chestnut", "teddy"],
};

/**
 * Things whose real-life colour is that colour, for "what colour is it?" and painting.
 * Kept stricter than LOOKS: no oranges (Vietnamese oranges are often green), no grapes (green or purple),
 * nothing man-made whose colour could be anything.
 */
const TRUE_COLOR: Partial<Record<ColorId, ItemId[]>> = {
  do: ["tomato", "strawberry"],
  vang: ["banana", "chick", "lemon"],
  "xanh-la": ["leaf", "frog", "broccoli"],
  "xanh-duong": ["droplet"],
  cam: ["carrot"],
  tim: ["eggplant"],
  hong: ["flamingo"],
  nau: ["chestnut", "bear"],
};

const levelColors = (level: Level) => COLOR_LEVELS[level] as readonly ColorId[];
const withLooks = (level: Level) => levelColors(level).filter((c) => LOOKS[c]?.length);
const withTrue = (level: Level) => levelColors(level).filter((c) => TRUE_COLOR[c]?.length);

/* ---------- M1. Chạm đúng màu (listen and choose, 2–4) ---------- */

const chamDungMau: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const pool = levelColors(level);
    return pick(pool, 3, rng).map((target): ChooseRound => {
      const others = pick(pool.filter((c) => c !== target), choices - 1, rng);
      return {
        kind: "choose",
        prompt: `${cap(cname(target))} đâu nhỉ? Con chạm vào ${cname(target)} nhé.`,
        short: cap(cname(target)),
        cards: shuffle([target, ...others], rng).map((c) => colorCard(c)),
        answers: [target],
        praise: `Đúng rồi! Đây là ${cname(target)}.`,
      };
    });
  },
};

/* ---------- M2. Tìm đồ cùng màu (tap all of one colour, 3–5) ---------- */

const timDoCungMau: GameContent = {
  rounds: (level, rng) => {
    const [right, total] = byLevel(level, [[2, 4], [2, 5], [3, 6]] as const);
    const pool = withLooks(level);
    return pick(pool, 3, rng).map((color): ChooseRound => {
      const yes = pick(LOOKS[color] ?? [], right, rng);
      const no = pick(pool.filter((c) => c !== color).flatMap((c) => LOOKS[c] ?? []), total - yes.length, rng);
      return {
        kind: "choose",
        prompt: `Con chạm vào tất cả những thứ ${cname(color)} nhé.`,
        short: `Tìm đồ ${cname(color)}`,
        cards: shuffle([...yes, ...no], rng).map((id) => itemCard(id)),
        answers: yes,
        scene: { color },
        praise: `Giỏi quá! Con tìm đủ những thứ ${cname(color)} rồi.`,
      };
    });
  },
};

/* ---------- M3. Quả này màu gì? (match a thing to its colour, 3–5) ---------- */

const mauGiDay: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return [0, 1].map(() => matchBoard(
      "Con chạm một tranh ở trên, rồi chạm vào màu của nó ở dưới nhé.",
      pick(withTrue(level), n, rng).map((c) => {
        const id = pickOne(TRUE_COLOR[c] ?? [], rng);
        return [itemCard(id), colorCard(c)] as const;
      }),
      rng,
    ));
  },
};

/* ---------- M4. Pha màu (paint mixing, drag-fill, 5–6) ---------- */

/** Paint mixing as taught in preschool art (pigments, not light). */
const MIXES: readonly (readonly [ColorId, ColorId, ColorId])[] = [
  ["do", "vang", "cam"],
  ["vang", "xanh-duong", "xanh-la"],
  ["do", "xanh-duong", "tim"],
  ["do", "trang", "hong"],
];

const phaMau: GameContent = {
  rounds: (level, rng) => {
    const mixes = level === 0 ? MIXES.slice(0, 3) : MIXES;
    const trayN = byLevel(level, [2, 3, 4] as const); // Gemini review 30/11/2026: Khó gets one more colour to choose from
    return pick(mixes, 3, rng).map(([a, b, result]): FillRound => {
      const wrong = pick((["cam", "xanh-la", "tim", "hong", "nau"] as ColorId[]).filter((c) => c !== result), trayN - 1, rng);
      const cells: Cell[] = [
        { fixed: { color: a }, say: cname(a) },
        { fixed: { sign: "+" } },
        { fixed: { color: b }, say: cname(b) },
        { fixed: { sign: "=" } },
        { gap: result, label: "?" },
      ];
      return {
        kind: "fill",
        prompt: `${cap(cname(a))} trộn với ${cname(b)} thì ra màu gì? Con kéo màu vào ô trống nhé.`,
        short: `${cap(bareColor(a))} + ${bareColor(b)} = ?`,
        cells,
        tray: shuffle([result, ...wrong], rng).map((c) => colorCard(c)),
        praise: `Đúng rồi! ${cap(bareColor(a))} trộn với ${bareColor(b)} ra ${cname(result)}.`,
      };
    });
  },
};

/* ======================= GIA ĐÌNH ======================= */

/** Family members, named from the child's point of view. */
const FAMILY_EASY: ItemId[] = ["dad", "mom", "grandpa", "grandma", "baby"];
const FAMILY_ALL: ItemId[] = [...FAMILY_EASY, "brother", "sister"];
const familyPool = (level: Level) => (level === 0 ? FAMILY_EASY : FAMILY_ALL);
/** The target plus distinct distractors. */
function pickApart(pool: readonly ItemId[], target: ItemId, n: number, rng: Rng): ItemId[] {
  const out: ItemId[] = [target];
  for (const p of shuffle(pool, rng)) if (out.length < n && !out.includes(p)) out.push(p);
  return out;
}

/* ---------- F1. Ai đây nhỉ? (listen and choose, 2–4) ---------- */

const aiDayNhi: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const pool = familyPool(level);
    return pick(pool, 3, rng).map((target): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(target))} đâu nhỉ? Con chạm vào ${name(target)} nhé.`,
      short: `${cap(name(target))} đâu?`,
      cards: shuffle(pickApart(pool, target, choices, rng), rng).map((id) => itemCard(id)),
      answers: [target],
      praise: `Đúng rồi! Đây là ${name(target)}.`,
    }));
  },
};

/* ---------- F2. Từ bé đến lớn (sequence by age, 4–5) ---------- */

type Step = { item: ItemId; say: string };
const S = {
  baby: { item: "baby", say: "Em bé" }, sister: { item: "sister", say: "Chị gái" }, brother: { item: "brother", say: "Anh trai" },
  mom: { item: "mom", say: "Mẹ" }, dad: { item: "dad", say: "Bố" }, grandma: { item: "grandma", say: "Bà" }, grandpa: { item: "grandpa", say: "Ông" },
} satisfies Record<string, Step>;
/** Age lines; the 3-step lines skip one middle generation and keep only very different ages. */
const LINES: readonly (readonly Step[])[] = [
  [S.baby, S.sister, S.mom, S.grandma],
  [S.baby, S.brother, S.mom, S.grandpa],
  [S.baby, S.sister, S.dad, S.grandpa],
];
const short = (line: readonly Step[]) => [line[0], line[1], line[3]] as Step[];

function sequenceRound(prompt: string, steps: readonly Step[], prePlaced: number, rng: Rng, praise: string): FillRound {
  const cells: Cell[] = steps.map((s, i) => (i < prePlaced ? { fixed: { item: s.item } as Pic, say: s.say } : { gap: `s${i}`, label: String(i + 1) }));
  const tray = shuffle(steps.slice(prePlaced).map((s, j) => ({ id: `s${j + prePlaced}`, pic: { item: s.item } as Pic, say: s.say })), rng);
  return { kind: "fill", prompt, cells, tray, inOrder: true, praise };
}

const tuBeDenLon: GameContent = {
  rounds: (level, rng) => {
    const prompt = "Ai nhỏ tuổi nhất? Con xếp từ người nhỏ nhất đến người lớn tuổi nhất nhé.";
    const pre = byLevel(level, [1, 1, 0] as const);
    return pick(LINES, 2, rng).map((line, i) => {
      const steps = level === 0 ? short(line) : line;
      return sequenceRound(prompt, steps, pre, rng, `${i ? "Giỏi quá!" : "Đúng rồi!"} ${steps.map((s) => s.say.toLowerCase()).join(", ")}.`);
    });
  },
};

/* ---------- F3. Lật thẻ cả nhà (flip cards, 3–6) ---------- */

const latTheCaNha: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return [0, 1].map((): FlipRound => ({
      kind: "flip",
      prompt: "Con lật hai thẻ. Nếu là cùng một người thì thẻ được giữ lại nhé.",
      cards: shuffle(pick(familyPool(level), n, rng).flatMap((id): FlipCard[] => [{ ...itemCard(id, `${id}-1`), pair: id }, { ...itemCard(id, `${id}-2`), pair: id }]), rng),
      praise: "Giỏi quá! Con tìm đủ cả nhà rồi.",
    }));
  },
};

/* ======================= NGHỆ THUẬT & SÁNG TẠO ======================= */

/* ---------- A2. Nhạc cụ tên gì? (listen and choose, 3–5; names only, no instrument sounds yet) ---------- */

const INSTRUMENTS_EASY: ItemId[] = ["drum", "guitar", "piano", "trumpet"];
const INSTRUMENTS_ALL: ItemId[] = [...INSTRUMENTS_EASY, "flute", "maracas", "violin"];

const nhacCu: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const pool = level === 0 ? INSTRUMENTS_EASY : INSTRUMENTS_ALL;
    return pick(pool, 3, rng).map((target): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(target))} đâu nhỉ? Con chạm vào ${name(target)} nhé.`,
      short: `${cap(name(target))} đâu?`,
      cards: shuffle([target, ...pick(pool.filter((p) => p !== target), choices - 1, rng)], rng).map((id) => itemCard(id)),
      answers: [target],
      praise: `Đúng rồi! Đây là ${name(target)}.`,
    }));
  },
};

/* ---------- A3. Xâu vòng hạt màu (pattern, drag-fill, 4–6) ---------- */

/** Pattern units: "AB" repeats A, B; "ABC" repeats A, B, C; "AAB" repeats A, A, B. */
const UNITS: readonly (readonly string[])[] = [["A", "B"], ["A", "B", "C"], ["A", "A", "B"]];
/** Said after the answer: what the rule of the necklace is (Nam 01/12/2026). */
const UNIT_WHY: Record<string, string> = {
  AB: "Đúng rồi! Hai hạt cứ thay phiên nhau.",
  ABC: "Đúng rồi! Ba hạt cứ lần lượt lặp lại.",
  AAB: "Đúng rồi! Cứ hai hạt giống nhau, rồi một hạt khác.",
};

/** A bead is a colour, or (plan 30/11/2026, "Quy luật: hình khối") a shape. */
type Bead = { id: string; pic: Pic; say: string; label: string };
const colorBead = (c: ColorId): Bead => ({ id: c, pic: { color: c }, say: cname(c), label: bareColor(c) });
const SHAPE_BEADS: Bead[] = [
  { id: "tron", pic: { shape: "tron" }, say: "hình tròn", label: "tròn" },
  { id: "vuong", pic: { shape: "vuong" }, say: "hình vuông", label: "vuông" },
  { id: "tam-giac", pic: { shape: "tam-giac" }, say: "hình tam giác", label: "tam giác" },
];

const xauVong: GameContent = {
  rounds: (level, rng) => {
    const units = level === 0 ? [UNITS[0]] : level === 1 ? [UNITS[0], UNITS[2]] : [UNITS[1], UNITS[2]];
    return [0, 1, 2, 3].map((i): FillRound => {
      const unit = pickOne(units, rng) as readonly string[];
      const letters = [...new Set(unit)];
      // Dễ: colours only. Vừa and Khó: every other necklace is made of shapes.
      const shapes = level > 0 && i % 2 === 1;
      const kinds: Bead[] = shapes ? SHAPE_BEADS : levelColors(1).map(colorBead);
      const used = pick(shapes ? kinds : levelColors(Math.min(level, 1) as Level).map(colorBead), letters.length, rng);
      const beadOf = (l: string) => used[letters.indexOf(l)] as Bead;
      const length = unit.length * 2 + (unit.length === 2 ? 1 : 0);
      const beads = Array.from({ length }, (_, k) => beadOf(unit[k % unit.length] as string));
      // One gap at the end; on Khó with an ABC unit, the last two beads are gaps (always two different beads).
      const gaps = level === 2 && unit.length === 3 && new Set(beads.slice(-2).map((b) => b.id)).size === 2 ? 2 : 1;
      const cells: Cell[] = beads.map((b, k) => (k >= length - gaps ? { gap: b.id, label: "?" } : { fixed: b.pic, say: b.say }));
      const answers = beads.slice(length - gaps);
      const extra = pick(kinds.filter((b) => !answers.some((a) => a.id === b.id)), 3 - answers.length, rng);
      return {
        kind: "fill",
        prompt: gaps === 2 ? "Con xâu tiếp hai hạt cho đúng quy luật nhé."
          : shapes ? "Hạt tiếp theo là hình gì? Con xâu tiếp cho đúng quy luật nhé." : "Hạt tiếp theo màu gì? Con xâu tiếp cho đúng quy luật nhé.",
        short: gaps === 2 ? "Xâu tiếp hai hạt" : shapes ? "Hạt tiếp theo hình gì?" : "Hạt tiếp theo màu gì?",
        cells,
        strung: true,
        tray: shuffle([...answers, ...extra], rng).map((b) => ({ id: b.id, pic: b.pic, say: b.say })),
        // One line per kind of rule (not the list of beads) keeps the number of lines to record small.
        praise: UNIT_WHY[unit.join("")] ?? "Đẹp quá! Con xâu đúng quy luật rồi.",
        why: beads.map((b, k) => (k >= length - gaps ? `*${b.label}*` : b.label)).join(", "),
      };
    });
  },
};

export const GROUP_CONTENT: Record<string, GameContent> = {
  "cham-dung-mau": chamDungMau,
  "tim-do-cung-mau": timDoCungMau,
  "mau-gi-day": mauGiDay,
  "pha-mau": phaMau,
  "ai-day-nhi": aiDayNhi,
  "tu-be-den-lon": tuBeDenLon,
  "lat-the-ca-nha": latTheCaNha,
  "nhac-cu": nhacCu,
  "xau-vong": xauVong,
};
