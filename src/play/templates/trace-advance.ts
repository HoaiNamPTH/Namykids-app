import type { TracePoint } from "../engine/types";

/** How many points ahead the finger may jump in one move (keeps the child on the line, not cutting corners). */
export const LOOK_AHEAD = 7;

export const pathOf = (pts: readonly TracePoint[]) => pts.map(([x, y], i) => `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

/** Where the finger has got to on the current stroke: the furthest point ahead within reach, or -1. */
export function traceAdvance(stroke: readonly TracePoint[], at: number, x: number, y: number, tolerance: number): number {
  let best = -1;
  const end = Math.min(stroke.length - 1, at + LOOK_AHEAD);
  for (let i = Math.max(0, at); i <= end; i++) {
    const [px, py] = stroke[i] as TracePoint;
    if (Math.hypot(px - x, py - y) <= tolerance) best = i;
  }
  return best;
}

