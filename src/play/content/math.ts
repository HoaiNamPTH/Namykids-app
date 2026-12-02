import { COLOR_LEVELS, COLORS, type ColorId } from "../colors";
import { ITEMS, type ItemId } from "../items";
import { deal, pick, pickOne, shuffle } from "../engine/random";
import type { Balloon, Card, Cell, ChooseRound, FillRound, GameContent, Level, PopRound, Rng, ShapeId } from "../engine/types";
import { letterName, LOOK_ALIKE } from "./letters";

/*
 * Toán (Nam 30/11/2026, from the Gemini review: "Số học & Tư duy" had no number games) and the
 * balloon game for letters, numbers and colours (Nam's idea, slowed down for 2–4-year-olds).
 */

const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const NUMBER_WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];
/** Nam 01/12/2026: each play has about 4 questions. */
export const MATH_ROUNDS = 4;
const numCard = (n: number): Card => ({ id: `n${n}`, pic: { glyph: String(n) }, say: NUMBER_WORDS[n] ?? String(n) });

/** Pictures that are easy to count: one clear object each. */
const COUNTABLE: ItemId[] = ["apple", "banana", "duck", "fish", "car", "star", "strawberry", "ball", "chick", "flower"];

/* ---------- Đếm số ---------- */
/** "Một, hai, ba." */
export const countAlong = (n: number) => `${cap(range(1, n).map((x) => NUMBER_WORDS[x]).join(", "))}.`;

const demSo: GameContent = {
  rounds: (level, rng) => {
    const [lo, hi] = byLevel(level, [[1, 3], [1, 5], [4, 10]] as const);
    const choices = byLevel(level, [2, 3, 3] as const);
    const items = pick(COUNTABLE, MATH_ROUNDS, rng);
    const counts = deal(range(lo, hi), MATH_ROUNDS, rng);
    return items.map((item, i): ChooseRound => {
      const n = counts[i] ?? lo;
      // Khó: the other numbers sit right next to the answer, so the child really has to count.
      const near = shuffle(range(Math.max(1, n - 2), Math.min(10, n + 2)).filter((x) => x !== n), rng);
      const others = level === 2 ? near.slice(0, choices - 1) : pick(range(1, Math.max(hi, choices + 1)).filter((x) => x !== n), choices - 1, rng);
      return {
        kind: "choose",
        prompt: `Có mấy ${name(item)}? Con đếm rồi chạm vào số đúng nhé.`,
        short: `Có mấy ${name(item)}?`,
        scene: { item, count: n },
        cards: shuffle([n, ...others], rng).sort((a, b) => a - b).map(numCard),
        answers: [`n${n}`],
        // The answer is explained by counting along with the child.
        praise: `${countAlong(n)} Có ${NUMBER_WORDS[n]} ${name(item)}.`,
        why: `${range(1, n).join(", ")}. Có *${n}* ${name(item)}`,
      };
    });
  },
};

/* ---------- Hình tròn, vuông, tam giác ---------- */
const SHAPE_NAME: Record<ShapeId, string> = { tron: "hình tròn", vuong: "hình vuông", "tam-giac": "hình tam giác", "chu-nhat": "hình chữ nhật" };
/** What makes each shape that shape, said after the answer (Nam 01/12/2026). */
const SHAPE_WHY: Record<ShapeId, [string, string]> = {
  tron: ["không có góc nào", "không có góc"],
  vuong: ["có bốn cạnh dài bằng nhau", "4 cạnh bằng nhau"],
  "tam-giac": ["có ba cạnh", "3 cạnh"],
  "chu-nhat": ["có hai cạnh dài và hai cạnh ngắn", "2 cạnh dài, 2 cạnh ngắn"],
};
const shapeCard = (s: ShapeId): Card => ({ id: s, pic: { shape: s }, say: SHAPE_NAME[s] });
/** Real objects whose picture clearly has the shape (checked against the images). */
const SHAPED: [ItemId, ShapeId][] = [["clock", "tron"], ["ball", "tron"], ["orange", "tron"], ["notebook", "chu-nhat"], ["bluebook", "chu-nhat"]];

const hinhHoc: GameContent = {
  rounds: (level, rng) => {
    if (level === 2) {
      return pick(SHAPED, MATH_ROUNDS, rng).map(([item, shape]): ChooseRound => ({
        kind: "choose",
        prompt: `${cap(name(item))} có hình gì nhỉ? Con chạm vào hình đúng nhé.`,
        short: `${cap(name(item))} hình gì?`,
        scene: { item },
        cards: shuffle(["tron", "vuong", "tam-giac", "chu-nhat"] as ShapeId[], rng).map(shapeCard),
        answers: [shape],
        praise: `Đúng rồi! ${cap(name(item))} có ${SHAPE_NAME[shape]}.`,
        why: `${cap(name(item))} có *${SHAPE_NAME[shape]}*`,
      }));
    }
    const pool: ShapeId[] = level === 0 ? ["tron", "vuong", "tam-giac"] : ["tron", "vuong", "tam-giac", "chu-nhat"];
    const n = byLevel(level, [2, 4, 4] as const);
    return deal(pool, MATH_ROUNDS, rng).map((target): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(SHAPE_NAME[target])} đâu nhỉ? Con chạm vào ${SHAPE_NAME[target]} nhé.`,
      short: `${cap(SHAPE_NAME[target])} đâu?`,
      cards: shuffle([target, ...pick(pool.filter((s) => s !== target), n - 1, rng)], rng).map(shapeCard),
      answers: [target],
      praise: `Đúng rồi! ${cap(SHAPE_NAME[target])} ${SHAPE_WHY[target][0]}.`,
      why: `*${cap(SHAPE_NAME[target])}*: ${SHAPE_WHY[target][1]}`,
    }));
  },
};

/* ---------- Nhiều hơn, ít hơn ---------- */
const nhieuIt: GameContent = {
  rounds: (level, rng) => {
    const pairs = shuffle<readonly [number, number]>(byLevel<readonly (readonly [number, number])[]>(level, [[[1, 4], [2, 5], [1, 5], [2, 4]], [[2, 4], [3, 5], [1, 3], [2, 3]], [[3, 4], [4, 5], [5, 6], [2, 3]]] as const), rng);
    return pick(COUNTABLE, MATH_ROUNDS, rng).map((item, i): ChooseRound => {
      const [a, b] = pairs[i] ?? [1, 4];
      const more = level === 0 || rng() < 0.5;
      const target = more ? b : a;
      const word = more ? "nhiều" : "ít";
      const group = (n: number): Card => ({ id: `g${n}`, pic: { item, count: n }, say: NUMBER_WORDS[n] ?? String(n) });
      return {
        kind: "choose",
        prompt: `Bên nào ${word} hơn? Con chạm vào nhóm có ${word} ${name(item)} hơn nhé.`,
        short: `Bên nào ${word} ${name(item)} hơn?`,
        cards: shuffle([group(a), group(b)], rng),
        answers: [`g${target}`],
        praise: more
          ? `Đúng rồi! ${cap(NUMBER_WORDS[b] ?? "")} nhiều hơn ${NUMBER_WORDS[a]}.`
          : `Đúng rồi! ${cap(NUMBER_WORDS[a] ?? "")} ít hơn ${NUMBER_WORDS[b]}.`,
        why: more ? `*${b}* nhiều hơn ${a}` : `*${a}* ít hơn ${b}`,
      };
    });
  },
};

/* ---------- Gộp trong phạm vi 5 ---------- */
const gopSo: GameContent = {
  rounds: (level, rng) => {
    const max = byLevel(level, [3, 4, 5] as const);
    const trayN = byLevel(level, [2, 3, 3] as const);
    const sums = range(2, max).flatMap((s) => range(1, s - 1).map((a) => [a, s - a] as const));
    const chosen = deal(sums, MATH_ROUNDS, rng);
    return pick(COUNTABLE, MATH_ROUNDS, rng).map((item, i): FillRound => {
      const [a, b] = chosen[i] ?? pickOne(sums, rng);
      const total = a + b;
      const wrong = pick(range(1, 5).filter((n) => n !== total), trayN - 1, rng);
      const cells: Cell[] = [
        { fixed: { item, count: a }, say: NUMBER_WORDS[a] ?? String(a) },
        { fixed: { sign: "và" } },
        { fixed: { item, count: b }, say: NUMBER_WORDS[b] ?? String(b) },
        { fixed: { sign: "là" } },
        { gap: `n${total}`, label: "?" },
      ];
      return {
        kind: "fill",
        prompt: `${cap(NUMBER_WORDS[a] ?? "")} và ${NUMBER_WORDS[b]} là mấy? Con kéo số vào ô trống nhé.`,
        short: `${a} và ${b} là mấy?`,
        cells,
        tray: shuffle([total, ...wrong], rng).map(numCard),
        praise: `Đúng rồi! ${cap(NUMBER_WORDS[a] ?? "")} và ${NUMBER_WORDS[b]} là ${NUMBER_WORDS[total]}.`,
        why: `${a} + ${b} = *${total}*`, // Nam 02/12/2026: the signs on screen; Vita still says "và ... là".
      };
    });
  },
};

/* ---------- Bóng bay ---------- */
const BALLOON_COLORS: ColorId[] = ["do", "vang", "xanh-la", "xanh-duong", "cam", "tim", "hong"];
/** Slow on purpose (Nam 30/11/2026): 2–4-year-olds need time; Khó is faster but still calm. */
const SECONDS = [12, 10, 8] as const;
const SIZE = [[5, 2], [6, 3], [7, 3]] as const; // balloons on screen, balloons to catch

export function balloonRound(level: Level, rng: Rng, target: string, others: readonly string[], say: (v: string) => string,
  prompt: string, short: string, praise: string): PopRound {
  const [total, catchN] = SIZE[level];
  const values = shuffle([...Array<string>(catchN).fill(target), ...Array.from({ length: total - catchN }, (_, i) => others[i % others.length] ?? target)], rng);
  const colors = shuffle(BALLOON_COLORS, rng);
  const balloons: Balloon[] = values.map((v, i) => ({ id: `b${i}`, label: v, color: colors[i % colors.length] ?? "do", say: say(v) }));
  return { kind: "pop", prompt, short, balloons, answers: balloons.filter((b) => b.label === target).map((b) => b.id), seconds: SECONDS[level], praise };
}

const EASY_LETTERS = ["a", "o", "b", "m", "t", "h", "l", "v", "c", "e", "s", "x"];
const bongBayChu: GameContent = {
  rounds: (level, rng) => pick(EASY_LETTERS.filter((l) => level < 2 || LOOK_ALIKE.some((g) => (g as readonly string[]).includes(l))), 3, rng).map((t) => {
    const twins = LOOK_ALIKE.find((g) => (g as readonly string[]).includes(t))?.filter((x) => x !== t) ?? [];
    const others = level === 2 ? [...twins, ...pick(EASY_LETTERS.filter((l) => l !== t), 2, rng)] : pick(EASY_LETTERS.filter((l) => l !== t), 3, rng);
    return balloonRound(level, rng, t, others, (v) => `chữ ${letterName(v)}`,
      `Con tìm các bóng có chữ ${letterName(t)} nhé.`, `Tìm chữ ${t}`, `Giỏi quá! Con bắt được hết bóng chữ ${letterName(t)} rồi.`);
  }),
};

const bongBaySo: GameContent = {
  rounds: (level, rng) => {
    const pool = byLevel(level, [range(1, 5), range(1, 9), range(1, 10)] as const);
    return pick(pool, MATH_ROUNDS, rng).map((n) => {
      // Khó: 6 and 9 look alike, so they come together.
      const twin = level === 2 && (n === 6 || n === 9) ? [String(15 - n)] : [];
      const others = [...twin, ...pick(pool.filter((x) => x !== n), 3, rng).map(String)];
      return balloonRound(level, rng, String(n), others, (v) => `số ${NUMBER_WORDS[Number(v)]}`,
        `Con tìm các bóng có số ${NUMBER_WORDS[n]} nhé.`, `Tìm số ${n}`, `Giỏi quá! Con bắt được hết bóng số ${NUMBER_WORDS[n]} rồi.`);
    });
  },
};

const bongBayMau: GameContent = {
  rounds: (level, rng) => {
    const pool = (COLOR_LEVELS[level] ?? COLOR_LEVELS[0] ?? []).filter((c) => c !== "trang");
    return pick(pool, 3, rng).map((c): PopRound => {
      const [total, catchN] = SIZE[level];
      const others = pick(pool.filter((x) => x !== c), Math.min(3, pool.length - 1), rng);
      const colors = shuffle([...Array<ColorId>(catchN).fill(c), ...Array.from({ length: total - catchN }, (_, i) => others[i % others.length] ?? c)], rng);
      const balloons: Balloon[] = colors.map((col, i) => ({ id: `b${i}`, color: col, say: COLORS[col].name }));
      return {
        kind: "pop",
        prompt: `Con tìm các bóng ${COLORS[c].name} nhé.`,
        short: `Tìm bóng ${COLORS[c].name.replace(/^màu /, "")}`,
        balloons,
        answers: balloons.filter((b) => b.color === c).map((b) => b.id),
        seconds: SECONDS[level],
        praise: `Giỏi quá! Con bắt được hết bóng ${COLORS[c].name} rồi.`,
      };
    });
  },
};

export const MATH_CONTENT: Record<string, GameContent> = {
  "dem-so": demSo,
  "hinh-hoc": hinhHoc,
  "nhieu-it": nhieuIt,
  "gop-so": gopSo,
  "bong-bay-chu": bongBayChu,
  "bong-bay-so": bongBaySo,
  "bong-bay-mau": bongBayMau,
};
