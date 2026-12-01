import type { TracePoint } from "../engine/types";

/*
 * Tô chữ theo nét (plan 30/11/2026). Lower-case print letters as the child writes them, stroke by stroke,
 * in a 100 x 140 box: x-height from y 50 to y 110, tall strokes from y 12, the dot at y 30.
 * Curves are sampled into points about 3 units apart so the finger can be followed along them.
 */

type Stroke = TracePoint[];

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

const join = (...parts: Stroke[]): Stroke => parts.flat();
const dot = (x: number, y: number): Stroke => [[x, y]];

const O = (): Stroke => arc(50, 80, 26, 30, 60, 360);
const HAT: Stroke = line([36, 40], [50, 28], [64, 40]);
const HORN = (x: number): Stroke => line([x, 54], [x + 12, 42]);
/** n, m, h: from the stem, up and over, then straight down. */
const hump = (x: number, w: number): Stroke => join(arc(x + w / 2, 74, w / 2, 20, 180, -180), line([x + w, 74], [x + w, 110]));

export const TRACE_LETTERS: Record<string, readonly Stroke[]> = {
  // Chữ tròn
  o: [O()],
  c: [arc(50, 80, 26, 30, 45, 270)],
  a: [arc(48, 80, 26, 30, 60, 360), line([76, 50], [76, 110])],
  ô: [O(), HAT],
  ơ: [O(), HORN(74)],
  e: [join(line([24, 80], [76, 80]), arc(50, 80, 26, 30, 0, 315))],
  // Chữ nét thẳng
  i: [line([50, 50], [50, 110]), dot(50, 30)],
  l: [line([50, 12], [50, 110])],
  t: [line([50, 24], [50, 110]), line([32, 50], [68, 50])],
  v: [line([26, 50], [50, 110], [74, 50])],
  x: [line([28, 50], [72, 110]), line([72, 50], [28, 110])],
  // Chữ có móc
  n: [line([30, 50], [30, 110]), hump(30, 40)],
  m: [line([18, 50], [18, 110]), hump(18, 32), hump(50, 32)],
  h: [line([30, 12], [30, 110]), hump(30, 40)],
  u: [join(line([30, 50], [30, 90]), arc(50, 90, 20, 20, 180, 180)), line([70, 50], [70, 110])],
  ư: [join(line([30, 50], [30, 90]), arc(50, 90, 20, 20, 180, 180)), line([70, 50], [70, 110]), HORN(70)],
};

export type TracePack = { id: string; name: string; letters: readonly string[] };
export const TRACE_PACKS: readonly TracePack[] = [
  { id: "to-chu-tron", name: "chữ tròn", letters: ["o", "c", "a", "ô", "ơ", "e"] },
  { id: "to-chu-thang", name: "chữ nét thẳng", letters: ["i", "l", "t", "v", "x"] },
  { id: "to-chu-moc", name: "chữ có móc", letters: ["n", "m", "h", "u", "ư"] },
];
