import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import { playType } from "../../ui/typography";
import Svg, { Circle, Path, Polygon } from "react-native-svg";
import type { TracePoint, TraceRound } from "../engine/types";
import { play } from "../theme";
import { markTraced, setTraceStyle, traceStyle, type TraceStyle } from "../trace-memory";
import { speak } from "../voice";
import { pathOf, traceAdvance } from "./trace-advance";

type Style = TraceStyle;
/** The three kinds of letters (Nam 02/12/2026: chữ in thường first); the choice is kept in trace-memory. */
export const STYLE_BUTTONS: { id: Style; label: string; say: string }[] = [
  { id: "lower", label: "a", say: "Chữ in thường" },
  { id: "upper", label: "A", say: "Chữ in hoa" },
  { id: "cursive", label: "Vở 1", say: "Chữ viết thường, vở lớp 1" },
];

type Props = { round: TraceRound; width: number; height: number; onSolved: () => void };
type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

/**
 * Tô chữ theo nét (E04 TRACE). The letter is drawn faint with a dotted middle line. A green dot shows where
 * to start and an arrow the way to go; the finger paints the stroke as it follows the line. Lifting the
 * finger keeps what is done, so a small hand can rest. Straying off the line is not a mistake: the paint
 * just waits for the finger to come back.
 */
export function TraceBoard({ round, width, height, onSolved }: Props) {
  const [stroke, setStroke] = useState(0);
  const [at, setAt] = useState(0);
  const state = useRef({ stroke: 0, at: 0, done: false });
  const box = useRef<{ x: number; y: number; scale: number } | null>(null);
  const viewRef = useRef<Measurable | null>(null);
  const [style, setStyle] = useState<Style>(traceStyle());
  const variant = round.styles?.[style];
  const strokes = variant?.strokes ?? round.strokes;
  const guides = variant?.guides ?? [50, 80, 110];
  // School letters are smaller in the box (x-height 40, not 60), so their track is thinner to keep the loops open.
  const k = style === "cursive" ? 0.6 : 1;
  useEffect(() => { state.current = { stroke: 0, at: 0, done: false }; setStroke(0); setAt(0); }, [round, style]);
  const pickStyle = (next: Style) => { setTraceStyle(next); setStyle(next); };

  // Nam 01/12/2026: with no paper card the letter can fill the board: frame just the letter (plus room for the
  // thick guide stroke), not the whole 100 x 140 notebook box.
  const frame = useMemo(() => {
    const all = strokes.flat();
    const ys = all.map((p) => p[1]), xs = all.map((p) => p[0]);
    const top = Math.min(...ys) - 14, bottom = Math.max(110, ...ys) + 14;
    const left = Math.max(0, Math.min(...xs) - 18), right = Math.min(100, Math.max(...xs) + 18);
    return { left, top, fw: right - left, fh: bottom - top };
  }, [strokes]);
  const h = Math.max(160, height - 16);
  const scale = Math.min(h / frame.fh, (width * 0.9) / frame.fw);
  const w = frame.fw * scale;

  const move = (e: GestureResponderEvent) => {
    const s = state.current;
    const b = box.current;
    if (s.done || !b) return;
    const pts = strokes[s.stroke];
    if (!pts) return;
    const x = (e.nativeEvent.pageX - b.x) / b.scale + frame.left;
    const y = (e.nativeEvent.pageY - b.y) / b.scale + frame.top;
    const next = traceAdvance(pts, s.at, x, y, round.tolerance);
    if (next < 0 || next <= s.at && pts.length > 1) return;
    if (next >= pts.length - 1) {
      // Stroke finished: on to the next one, or the letter is done.
      if (s.stroke + 1 < strokes.length) {
        s.stroke += 1; s.at = 0;
        setStroke(s.stroke); setAt(0);
      } else {
        s.done = true; s.at = pts.length - 1;
        setAt(s.at);
        markTraced(round.letter.toLowerCase());
        void speak(round.praise).then(onSolved);
      }
      return;
    }
    s.at = next;
    setAt(next);
  };

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const ev = { nativeEvent: { pageX: e.nativeEvent.pageX, pageY: e.nativeEvent.pageY } } as GestureResponderEvent;
      viewRef.current?.measureInWindow((x, y) => { box.current = { x, y, scale }; move(ev); });
    },
    onPanResponderMove: (e) => move(e),
  }), [round, strokes, scale, frame]);

  const current = strokes[stroke] ?? [];
  const start = current[at] ?? current[0];
  const ahead = current[Math.min(current.length - 1, at + 4)];
  const arrow = round.arrows && start && ahead && current.length > 1 ? arrowAt(start, ahead, k) : null;
  const finished = state.current.done;

  return <View style={styles.wrap}>
    {round.styles ? <View style={styles.picker}>
      {STYLE_BUTTONS.map((b) => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.say} accessibilityState={{ selected: style === b.id }}
        hitSlop={4} onPress={() => { if (b.id !== style) pickStyle(b.id); }}
        style={({ pressed }) => [styles.pick, style === b.id && styles.pickOn, pressed && { opacity: 0.8 }]}>
        <Text style={[styles.pickText, style === b.id && styles.pickTextOn]}>{b.label}</Text>
      </Pressable>)}
    </View> : null}
    <View {...responder.panHandlers} style={[styles.paper, { width: w + 24, height: frame.fh * scale + 24 }]}>
      <View ref={(r) => { viewRef.current = r as unknown as Measurable | null; }} pointerEvents="none">
      <Svg width={w} height={frame.fh * scale} viewBox={`${frame.left} ${frame.top} ${frame.fw} ${frame.fh}`}>
        {/* writing lines, like a kindergarten notebook */}
        {guides.filter((y) => y >= frame.top && y <= frame.top + frame.fh).map((y) => <Path key={y} d={`M ${frame.left + 2} ${y} L ${frame.left + frame.fw - 2} ${y}`} stroke="#FFFFFF" strokeOpacity={y === 110 ? 0.95 : 0.55} strokeWidth={y === 110 ? 1.4 : 0.8} />)}
        {strokes.map((pts, i) => pts.length === 1
          ? <Circle key={`g${i}`} cx={pts[0]?.[0]} cy={pts[0]?.[1]} r={7 * k} fill="#FFFFFF" fillOpacity={0.92} />
          : <Path key={`g${i}`} d={pathOf(pts)} stroke="#FFFFFF" strokeOpacity={0.92} strokeWidth={18 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
        {strokes.map((pts, i) => pts.length > 1
          ? <Path key={`d${i}`} d={pathOf(pts)} stroke="#9AA8C0" strokeWidth={1.6 * k} strokeDasharray={`${3 * k} ${4 * k}`} strokeLinecap="round" fill="none" />
          : null)}
        {strokes.map((pts, i) => {
          const upto = i < stroke || finished ? pts : i === stroke ? pts.slice(0, at + 1) : [];
          if (!upto.length) return null;
          return pts.length === 1 || upto.length === 1
            ? (i < stroke || finished ? <Circle key={`p${i}`} cx={pts[0]?.[0]} cy={pts[0]?.[1]} r={6.5 * k} fill={play.leaf} /> : null)
            : <Path key={`p${i}`} d={pathOf(upto)} stroke={play.leaf} strokeWidth={13 * k} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
        })}
        {!finished && start ? <Circle cx={start[0]} cy={start[1]} r={7.5 * k} fill="#FFFFFF" stroke={play.leaf} strokeWidth={3 * k} /> : null}
        {!finished && arrow ? <Polygon points={arrow} fill="#E2622B" /> : null}
      </Svg>
      </View>
    </View>
  </View>;
}

/** A small arrow head a little ahead of the start dot, pointing along the stroke. */
function arrowAt(from: TracePoint, to: TracePoint, k = 1): string {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const tipX = from[0] + ux * 20 * k, tipY = from[1] + uy * 20 * k;
  const baseX = from[0] + ux * 12 * k, baseY = from[1] + uy * 12 * k;
  const px = -uy * 5 * k, py = ux * 5 * k;
  return `${tipX},${tipY} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}`;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Nam 01/12/2026: no white paper card (one frame less on screen); the letter sits right on the sky.
  paper: { alignItems: "center", justifyContent: "center" },
  picker: { position: "absolute", top: 0, right: 0, flexDirection: "row", gap: 4, padding: 4, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.9)", zIndex: 5 },
  pick: { minWidth: 44, minHeight: 36, paddingHorizontal: 10, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  pickOn: { backgroundColor: play.leaf },
  pickText: { ...playType.bodyBold, fontSize: 17, color: play.ink },
  pickTextOn: { color: "#FFFFFF" },
});
