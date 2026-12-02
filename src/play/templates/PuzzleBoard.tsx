import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, PanResponder, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { shuffle } from "../engine/random";
import type { PuzzleRound } from "../engine/types";
import { ITEMS } from "../items";
import { play } from "../theme";
import { speak } from "../voice";

type Props = { round: PuzzleRound; width: number; height: number; onSolved: () => void; onRight?: () => void };
type Rect = { x: number; y: number; w: number; h: number };
type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

/**
 * Ghép mảnh tranh (plan 30/11/2026). The frame on the left shows the picture faintly; the pieces wait on the right.
 * Drag a piece onto its place, or tap the piece and then the place. A piece only stays where it belongs.
 */
export function PuzzleBoard({ round, width, height, onSolved, onRight }: Props) {
  const n = round.rows * round.cols;
  const [placed, setPlaced] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [shake, setShake] = useState<{ id: number; t: number } | null>(null);
  const slotRefs = useRef<Record<number, Measurable | null>>({});
  const order = useMemo(() => shuffle(Array.from({ length: n }, (_, i) => i), Math.random), [n, round]);
  useEffect(() => { setPlaced([]); setSelected(null); }, [round]);

  const frame = Math.min(height - 12, width * 0.5);
  const cw = frame / round.cols, ch = frame / round.rows;
  const trayCols = Math.ceil(n / Math.ceil(n / 3));
  const piece = Math.min(cw, ch, (width - frame - 40) / trayCols - 10, 110);
  const src = ITEMS[round.item].image as ImageSourcePropType;

  const put = (pieceId: number, slot: number): boolean => {
    setSelected(null);
    if (pieceId !== slot || placed.includes(pieceId)) {
      setShake({ id: pieceId, t: Date.now() });
      void speak("Chưa đúng chỗ rồi. Con thử lại nhé.");
      return false;
    }
    const next = [...placed, pieceId];
    setPlaced(next);
    if (next.length >= n) { onRight?.(); void speak(round.praise).then(onSolved); }
    return true;
  };
  const measure = () => new Promise<Record<number, Rect>>((resolve) => {
    const entries = Object.entries(slotRefs.current).filter(([i, r]) => r && !placed.includes(Number(i)));
    const out: Record<number, Rect> = {};
    if (!entries.length) return resolve(out);
    let left = entries.length;
    entries.forEach(([i, r]) => r?.measureInWindow((x, y, w, h) => { out[Number(i)] = { x, y, w, h }; if (--left === 0) resolve(out); }));
  });

  return <View style={styles.wrap}>
    <View style={[styles.frame, { width: frame, height: frame, backgroundColor: round.tint }]}>
      <Image accessible={false} source={src} resizeMode="contain" style={[StyleSheet.absoluteFill, { opacity: 0.18 }]} />
      {Array.from({ length: n }, (_, i) => {
        const r = Math.floor(i / round.cols), c = i % round.cols;
        return <Pressable key={i} ref={(v) => { slotRefs.current[i] = v as unknown as Measurable | null; }} accessibilityRole="button" accessibilityLabel={`Ô ${i + 1}`}
          onPress={() => { if (selected !== null) put(selected, i); }}
          style={[styles.slot, { left: c * cw, top: r * ch, width: cw, height: ch }]}>
          {placed.includes(i) ? <Piece src={src} frame={frame} rows={round.rows} cols={round.cols} index={i} w={cw} h={ch} /> : null}
        </Pressable>;
      })}
    </View>
    <View style={[styles.tray, { width: trayCols * (piece + 12) }]}>
      {order.map((i) => placed.includes(i) ? <View key={i} style={{ width: piece, height: piece }} />
        : <Drag key={i} size={piece} selected={selected === i} shake={shake?.id === i ? shake.t : 0}
          onTap={() => setSelected(i)}
          onDrop={async (x, y) => { const rects = await measure(); const hit = Object.entries(rects).find(([, r]) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h); return hit ? put(i, Number(hit[0])) : false; }}>
          <View style={{ width: piece, height: piece, backgroundColor: round.tint, borderRadius: 10, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
            <Piece src={src} frame={frame * (piece / Math.max(cw, ch))} rows={round.rows} cols={round.cols} index={i} w={cw * (piece / Math.max(cw, ch))} h={ch * (piece / Math.max(cw, ch))} />
          </View>
        </Drag>)}
    </View>
  </View>;
}

/** One piece: the whole picture, shifted so only this piece's part shows. */
function Piece({ src, frame, rows, cols, index, w, h }: { src: ImageSourcePropType; frame: number; rows: number; cols: number; index: number; w: number; h: number }) {
  const r = Math.floor(index / cols), c = index % cols;
  return <View style={{ width: w, height: h, overflow: "hidden" }}>
    <Image accessible={false} source={src} resizeMode="contain" style={{ position: "absolute", width: frame, height: frame, left: -c * (frame / cols), top: -r * (frame / rows) }} />
  </View>;
}

function Drag({ size, selected, shake, onTap, onDrop, children }: {
  size: number; selected: boolean; shake: number; onTap: () => void; onDrop: (x: number, y: number) => Promise<boolean>; children: React.ReactNode;
}) {
  const pos = useRef(new Animated.ValueXY()).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const start = useRef<Rect | null>(null);
  const view = useRef<View>(null);
  const [lifted, setLifted] = useState(false);
  const h = useRef({ onTap, onDrop });
  h.current = { onTap, onDrop };
  useEffect(() => {
    if (!shake) return;
    Animated.sequence([-8, 8, -5, 0].map((v) => Animated.timing(shakeX, { toValue: v, duration: 80, useNativeDriver: false }))).start();
  }, [shake, shakeX]);
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { view.current?.measureInWindow((x, y, w, hh) => { start.current = { x, y, w, h: hh }; }); },
    onPanResponderMove: (_e, g) => { if (Math.hypot(g.dx, g.dy) > 6) setLifted(true); pos.setValue({ x: g.dx, y: g.dy }); },
    onPanResponderRelease: (_e, g) => {
      const back = () => { setLifted(false); Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start(); };
      if (Math.hypot(g.dx, g.dy) < 8) { pos.setValue({ x: 0, y: 0 }); setLifted(false); h.current.onTap(); return; }
      const r = start.current;
      if (!r) return back();
      void h.current.onDrop(r.x + r.w / 2 + g.dx, r.y + r.h / 2 + g.dy).then((ok) => { if (ok) { pos.setValue({ x: 0, y: 0 }); setLifted(false); } else back(); });
    },
    onPanResponderTerminate: () => { setLifted(false); Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(); },
  })).current;
  return <Animated.View ref={view} {...responder.panHandlers} accessibilityRole="button" accessibilityLabel="Mảnh tranh"
    style={[{ width: size, height: size, transform: [{ translateX: Animated.add(pos.x, shakeX) }, { translateY: pos.y }] }, styles.piece, selected && styles.selected, lifted && styles.lifted]}>
    {children}
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 28 },
  frame: { borderRadius: 18, borderWidth: 4, borderColor: "#FFFFFF", overflow: "hidden", shadowColor: play.shadow, shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  slot: { position: "absolute", borderWidth: 1, borderColor: "rgba(28,42,90,0.18)", borderStyle: "dashed" },
  tray: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "center", zIndex: 5 },
  piece: { borderRadius: 12, borderWidth: 3, borderColor: "#FFFFFF", backgroundColor: "#FFFFFF", shadowColor: play.shadow, shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  selected: { borderColor: play.leaf },
  lifted: { zIndex: 50, elevation: 12, shadowOpacity: 0.35, shadowRadius: 14 },
});
