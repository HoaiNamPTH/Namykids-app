import type { TracePoint } from "../engine/types";

/*
 * Tô chữ theo nét. Nam 02/12/2026: three kinds of letters, all 29 of the Vietnamese alphabet in each,
 * and the child picks the kind in the game (chữ in thường by default):
 *  - chữ in thường: the print letters of picture books. Box 100 x 140, x-height y 50..110, tall strokes from y 14.
 *  - chữ in hoa: capitals, y 30..110 (room above for ă, â, ơ marks).
 *  - chữ viết thường: the joined school letters of "vở tập viết lớp 1", on a grid of ô li 20 units high:
 *    x-height y 70..110 (2 ô li), loops up to y 10 (5 ô li), t to y 50, d to y 30, tails down to y 150..170.
 * Strokes keep the order and direction children are taught; curves are sampled about 3 units apart.
 */

type Stroke = TracePoint[];
export type TraceStyle = "lower" | "upper" | "cursive";

const STEP = 3;

function line(...pts: TracePoint[]): Stroke {
  const out: TracePoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i] as TracePoint;
    const [bx, by] = pts[i + 1] as TracePoint;
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / STEP));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  out.push(pts[pts.length - 1] as TracePoint);
  return out;
}

/** Arc of an ellipse centred (cx, cy). Angles in degrees, 0 = right, 90 = up; a positive sweep turns anticlockwise on screen. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, sweep: number): Stroke {
  const len = (Math.abs(sweep) / 360) * 2 * Math.PI * ((rx + ry) / 2);
  const n = Math.max(2, Math.round(len / STEP));
  return Array.from({ length: n + 1 }, (_, k) => {
    const a = ((from + (sweep * k) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy - ry * Math.sin(a)] as TracePoint;
  });
}

/** A smooth curve through the given points (Catmull-Rom), for the joined school letters. */
function smooth(...pts: TracePoint[]): Stroke {
  const out: TracePoint[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)] as TracePoint, p1 = pts[i] as TracePoint, p2 = pts[i + 1] as TracePoint, p3 = pts[Math.min(pts.length - 1, i + 2)] as TracePoint;
    const n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1] as TracePoint);
  return out;
}

const join = (...parts: Stroke[]): Stroke => parts.flat();
const dot = (x: number, y: number): Stroke => [[x, y]];
const hat = (x: number, y: number): Stroke => line([x - 13, y + 10], [x, y], [x + 13, y + 10]);
const breve = (x: number, y: number): Stroke => arc(x, y, 12, 9, 180, 180);
const horn = (x: number, y: number): Stroke => line([x, y], [x + 12, y - 12]);
const bar = (x1: number, x2: number, y: number): Stroke => line([x1, y], [x2, y]);

/* ---------- chữ in thường ---------- */

const bowl = (): Stroke => arc(48, 80, 25, 30, 60, 360);
const O = (): Stroke => arc(50, 80, 26, 30, 60, 360);
/** n, m, h: from the stem near the top, up and over, then straight down. */
const hump = (x: number, w: number): Stroke => join(arc(x + w / 2, 72, w / 2, 20, 180, -180), line([x + w, 72], [x + w, 110]));
/** b, p: the bowl to the right of a stem, drawn clockwise from the stem. */
const bowlRight = (x: number): Stroke => arc(x + 24, 80, 24, 30, 160, -320);
const A = (): Stroke[] => [bowl(), line([73, 50], [73, 110])];
const E = (): Stroke => join(line([26, 78], [76, 78]), arc(51, 80, 25, 30, 0, 315));
const U = (): Stroke[] => [join(line([30, 50], [30, 90]), arc(50, 90, 20, 20, 180, 180)), line([70, 50], [70, 110])];
const D = (): Stroke[] => [bowl(), line([73, 14], [73, 110])];

export const TRACE_LETTERS: Record<string, readonly Stroke[]> = {
  a: A(), ă: [...A(), breve(48, 30)], â: [...A(), hat(48, 28)],
  b: [line([28, 14], [28, 110]), bowlRight(28)],
  c: [arc(52, 80, 25, 30, 45, 270)],
  d: D(), đ: [...D(), bar(58, 88, 30)],
  e: [E()], ê: [E(), hat(51, 28)],
  g: [bowl(), join(line([73, 50], [73, 118]), arc(57, 118, 16, 14, 0, -180))],
  h: [line([30, 14], [30, 110]), hump(30, 40)],
  i: [line([50, 50], [50, 110]), dot(50, 30)],
  k: [line([30, 14], [30, 110]), line([68, 50], [30, 86]), line([42, 76], [70, 110])],
  l: [line([50, 14], [50, 110])],
  m: [line([18, 50], [18, 110]), hump(18, 32), hump(50, 32)],
  n: [line([30, 50], [30, 110]), hump(30, 40)],
  o: [O()], ô: [O(), hat(50, 28)], ơ: [O(), horn(74, 54)],
  p: [line([28, 50], [28, 136]), bowlRight(28)],
  q: [bowl(), line([73, 50], [73, 136])],
  r: [line([34, 50], [34, 110]), arc(52, 70, 18, 18, 180, -110)],
  s: [join(arc(50, 65, 22, 15, 20, 250), arc(50, 95, 22, 15, 90, -250))],
  t: [line([50, 26], [50, 110]), bar(32, 68, 50)],
  u: U(), ư: [...U(), horn(70, 54)],
  v: [line([26, 50], [50, 110], [74, 50])],
  x: [line([28, 50], [72, 110]), line([72, 50], [28, 110])],
  y: [line([28, 50], [52, 104]), line([74, 50], [40, 136])],
};

/* ---------- chữ in hoa ---------- */

const capA = (): Stroke[] => [line([50, 30], [22, 110]), line([50, 30], [78, 110]), bar(34, 66, 82)];
const capD = (): Stroke[] => [line([28, 30], [28, 110]), join(line([28, 30], [44, 30]), arc(44, 70, 32, 40, 90, -180), line([44, 110], [28, 110]))];
const capE = (): Stroke[] => [line([30, 30], [30, 110]), bar(30, 72, 30), bar(30, 66, 70), bar(30, 74, 110)];
const capO = (): Stroke => arc(50, 70, 30, 40, 90, 360);
const capP = (): Stroke[] => [line([28, 30], [28, 110]), join(line([28, 30], [50, 30]), arc(50, 50, 22, 20, 90, -180), line([50, 70], [28, 70]))];
const capU = (): Stroke => join(line([26, 30], [26, 84]), arc(50, 84, 24, 26, 180, 180), line([74, 84], [74, 30]));

export const TRACE_UPPER: Record<string, readonly Stroke[]> = {
  A: capA(), Ă: [...capA(), breve(50, 14)], Â: [...capA(), hat(50, 12)],
  B: [line([28, 30], [28, 110]), join(line([28, 30], [50, 30]), arc(50, 49, 20, 19, 90, -180), line([50, 68], [28, 68])), join(line([28, 68], [54, 68]), arc(54, 89, 22, 21, 90, -180), line([54, 110], [28, 110]))],
  C: [arc(54, 70, 30, 40, 45, 270)],
  D: capD(), Đ: [...capD(), bar(14, 42, 70)],
  E: capE(), Ê: [...capE(), hat(50, 12)],
  G: [arc(54, 70, 30, 40, 45, 270), line([56, 74], [82, 74], [82, 104])],
  H: [line([26, 30], [26, 110]), line([74, 30], [74, 110]), bar(26, 74, 70)],
  I: [line([50, 30], [50, 110])],
  K: [line([28, 30], [28, 110]), line([74, 30], [28, 78]), line([42, 66], [76, 110])],
  L: [line([30, 30], [30, 110], [72, 110])],
  M: [line([20, 30], [20, 110]), line([20, 30], [50, 86], [80, 30]), line([80, 30], [80, 110])],
  N: [line([26, 30], [26, 110]), line([26, 30], [74, 110]), line([74, 110], [74, 30])],
  O: [capO()], Ô: [capO(), hat(50, 12)], Ơ: [capO(), horn(76, 40)],
  P: capP(),
  Q: [capO(), line([58, 92], [82, 118])],
  R: [...capP(), line([46, 70], [76, 110])],
  S: [join(arc(50, 50, 24, 20, 20, 250), arc(50, 90, 24, 20, 90, -250))],
  T: [bar(20, 80, 30), line([50, 30], [50, 110])],
  U: [capU()], Ư: [capU(), horn(74, 38)],
  V: [line([22, 30], [50, 110], [78, 30])],
  X: [line([24, 30], [76, 110]), line([76, 30], [24, 110])],
  Y: [line([22, 30], [50, 72]), line([78, 30], [50, 72], [50, 110])],
};

/* ---------- chữ viết thường (vở tập viết lớp 1) ---------- */

/** Nét cong kín of a, d, g, q: from the top right, anticlockwise, closed. */
const ck = (): Stroke => smooth([62, 76], [52, 70], [40, 74], [34, 90], [38, 105], [50, 110], [60, 103], [64, 90], [62, 76]);
/** Nét móc ngược phải: down from `top`, then a small hook to the right on the baseline. */
const hook = (x: number, top: number): Stroke => join(line([x, top], [x, 100]), smooth([x, 100], [x + 3, 108], [x + 9, 110], [x + 15, 104]));
/** Nét khuyết xuôi of b, h, k, l: up into a tall loop, then straight down. */
const loopUp = (x: number): Stroke => smooth([x - 10, 88], [x - 2, 62], [x + 8, 26], [x + 6, 10], [x, 14], [x - 2, 40], [x - 2, 110]);
/** Nét khuyết ngược of g, y: down below the line into a loop, back up to the baseline. */
const loopDown = (x: number): Stroke => smooth([x, 70], [x, 130], [x - 4, 160], [x - 12, 170], [x - 18, 162], [x - 12, 140], [x + 2, 118], [x + 10, 112]);
/** Nét móc hai đầu of h, n, m, p: up from the stem, over, down and a hook. */
const twoHook = (x: number, w: number): Stroke => smooth([x, 98], [x + 5, 78], [x + w * 0.55, 70], [x + w, 78], [x + w, 100], [x + w + 4, 110], [x + w + 12, 106]);
const cA = (): Stroke[] => [ck(), hook(64, 70)];
const cD = (): Stroke[] => [ck(), hook(64, 30)];
const cE = (): Stroke => smooth([36, 96], [50, 94], [62, 84], [56, 72], [44, 72], [36, 86], [38, 102], [50, 110], [64, 104]);
const cO = (): Stroke => smooth([58, 72], [48, 70], [38, 77], [34, 92], [41, 107], [53, 110], [63, 99], [63, 82], [56, 71], [52, 76], [60, 80], [70, 77]);
const cU = (): Stroke[] => [join(line([24, 92], [36, 70]), smooth([36, 70], [36, 98], [42, 109], [53, 107], [60, 94])), hook(62, 70)];

export const TRACE_CURSIVE: Record<string, readonly Stroke[]> = {
  a: cA(), ă: [...cA(), breve(50, 52)], â: [...cA(), hat(50, 50)],
  b: [loopUp(38), smooth([36, 100], [41, 78], [54, 70], [64, 78], [62, 96], [52, 106], [50, 94], [60, 88], [72, 86])],
  c: [smooth([62, 78], [60, 72], [52, 70], [40, 76], [34, 92], [40, 106], [52, 110], [63, 103])],
  d: cD(), đ: [...cD(), bar(54, 76, 46)],
  e: [cE()], ê: [cE(), hat(50, 52)],
  g: [ck(), loopDown(64)],
  h: [loopUp(36), twoHook(34, 26)],
  i: [join(line([32, 92], [46, 70]), hook(46, 70)), dot(46, 54)],
  k: [loopUp(36), smooth([34, 96], [42, 76], [56, 70], [62, 78], [54, 88], [44, 90], [56, 94], [60, 104], [66, 110], [74, 106])],
  l: [smooth([28, 92], [40, 60], [48, 24], [44, 10], [38, 14], [36, 40], [36, 98], [40, 109], [48, 110], [55, 104])],
  m: [smooth([18, 80], [23, 70], [29, 74], [29, 110]), smooth([29, 98], [33, 78], [41, 70], [48, 77], [48, 110]), twoHook(48, 20)],
  n: [smooth([20, 80], [26, 70], [32, 74], [32, 110]), twoHook(32, 26)],
  o: [cO()], ô: [cO(), hat(48, 52)], ơ: [cO(), horn(66, 76)],
  p: [line([28, 92], [40, 70]), line([40, 70], [40, 150]), twoHook(40, 24)],
  q: [ck(), line([64, 70], [64, 150])],
  r: [smooth([28, 98], [42, 70], [46, 62], [43, 72], [52, 70], [60, 74], [62, 86], [62, 100], [66, 110], [73, 106])],
  s: [smooth([30, 96], [46, 66], [50, 76], [58, 90], [56, 104], [46, 110], [38, 104], [44, 96])],
  t: [join(line([32, 92], [46, 50]), hook(46, 50)), bar(34, 58, 70)],
  u: cU(), ư: [...cU(), horn(64, 74)],
  v: [smooth([22, 80], [28, 70], [34, 76], [34, 96], [42, 109], [52, 104], [58, 88], [60, 72], [56, 80], [62, 84], [72, 80])],
  x: [smooth([26, 78], [36, 70], [46, 76], [48, 90], [44, 104], [34, 110], [26, 104]), smooth([70, 78], [60, 70], [50, 76], [48, 90], [52, 104], [62, 110], [70, 104])],
  y: [join(line([24, 92], [36, 70]), smooth([36, 70], [36, 98], [42, 109], [53, 107], [60, 94])), loopDown(62)],
};

/** The lines drawn behind each kind of letter, like the page the child knows. */
export const TRACE_GUIDES: Record<TraceStyle, readonly number[]> = {
  lower: [50, 80, 110],
  upper: [30, 70, 110],
  cursive: [10, 30, 50, 70, 90, 110, 130, 150, 170],
};

/** Strokes of one letter (given in lower case) in one kind of writing. */
export function traceStrokes(letter: string, style: TraceStyle): readonly Stroke[] {
  if (style === "upper") return TRACE_UPPER[letter.toUpperCase()] ?? [];
  if (style === "cursive") return TRACE_CURSIVE[letter] ?? [];
  return TRACE_LETTERS[letter] ?? [];
}

/** Easier letters first: straight strokes, then round ones and humps, then tall and hanging ones. */
export const TRACE_LEVELS: readonly (readonly string[])[] = [
  ["i", "l", "t", "o", "c", "u", "v", "x"],
  ["a", "ă", "â", "e", "ê", "ô", "ơ", "ư", "n", "m", "h", "r", "s"],
  ["b", "d", "đ", "g", "k", "p", "q", "y"],
];
