import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import { playType } from "../../ui/typography";
import { sortResult } from "../engine/judge";
import type { SortBin, SortCard, SortRound } from "../engine/types";
import { play } from "../theme";
import { speak } from "../voice";
import { CardFace, PicView } from "./common";

type Props = { round: SortRound; width: number; height: number; onSolved: () => void; onRight?: () => void };
type Rect = { x: number; y: number; w: number; h: number };
type Measurable = { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void };

/**
 * Kéo vào đúng nhà (plan 30/11/2026): cards on top, two or three boxes below. Drag a card into its box,
 * or tap the card and then the box. A card in the right box stays there, small, and Nami says why.
 */
export function SortBoard({ round, width, height, onSolved, onRight }: Props) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [shake, setShake] = useState<{ id: string; n: number } | null>(null);
  const binRefs = useRef<Record<string, Measurable | null>>({});
  useEffect(() => { setPlaced([]); setSelected(null); }, [round]);

  const n = round.cards.length;
  const size = Math.max(56, Math.min(96, (width - 14 * n) / n, height * 0.3));
  const binW = Math.min(240, (width - 20 * round.bins.length) / round.bins.length);
  const binH = Math.max(120, height - size - 40);

  const put = (cardId: string, binId: string): boolean => {
    const result = sortResult(round, placed, cardId, binId);
    setSelected(null);
    if (result === "wrong") {
      setShake({ id: cardId, n: Date.now() });
      void speak("Chưa đúng chỗ rồi. Con thử lại nhé.");
      return false;
    }
    const card = round.cards.find((c) => c.id === cardId);
    setPlaced([...placed, cardId]);
    if (result === "done") {
      onRight?.();
      void speak(card?.placed ?? "").then(() => speak(round.praise)).then(onSolved);
    } else if (card) void speak(card.placed);
    return true;
  };

  const measure = () => new Promise<Record<string, Rect>>((resolve) => {
    const entries = Object.entries(binRefs.current).filter(([, r]) => r);
    const out: Record<string, Rect> = {};
    if (!entries.length) return resolve(out);
    let left = entries.length;
    entries.forEach(([id, r]) => r?.measureInWindow((x, y, w, h) => { out[id] = { x, y, w, h }; if (--left === 0) resolve(out); }));
  });

  return <View style={styles.wrap}>
    <View style={styles.tray}>
      {round.cards.map((card) => <DragCard key={card.id} card={card} size={size} hidden={placed.includes(card.id)} selected={selected === card.id}
        shake={shake?.id === card.id ? shake.n : 0}
        onTap={() => { setSelected(card.id); void speak(card.say); }}
        onDrop={async (cx, cy) => {
          const rects = await measure();
          const hit = Object.entries(rects).find(([, r]) => cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h);
          return hit ? put(card.id, hit[0]) : false;
        }} />)}
    </View>
    <View style={styles.bins}>
      {round.bins.map((bin) => <Bin key={bin.id} bin={bin} w={binW} h={binH} inside={round.cards.filter((c) => c.bin === bin.id && placed.includes(c.id))}
        setRef={(r) => { binRefs.current[bin.id] = r; }}
        onTap={() => (selected ? put(selected, bin.id) : void speak(bin.say))} />)}
    </View>
  </View>;
}

function Bin({ bin, w, h, inside, setRef, onTap }: { bin: SortBin; w: number; h: number; inside: SortCard[]; setRef: (r: Measurable | null) => void; onTap: () => void }) {
  const pic = Math.min(70, h * 0.4);
  return <Pressable ref={(r) => setRef(r as unknown as Measurable | null)} accessibilityRole="button" accessibilityLabel={bin.label} onPress={onTap}
    style={({ pressed }) => [styles.bin, { width: w, height: h }, pressed && { opacity: 0.85 }]}>
    <View style={styles.binHead}>
      <PicView pic={bin.pic} size={pic} />
      <Text style={styles.binLabel} numberOfLines={1} adjustsFontSizeToFit>{bin.label}</Text>
    </View>
    <View style={styles.inside}>
      {inside.map((c) => <PicView key={c.id} pic={c.pic} size={Math.min(56, w / 3.2)} />)}
    </View>
  </Pressable>;
}

function DragCard({ card, size, hidden, selected, shake, onTap, onDrop }: {
  card: SortCard; size: number; hidden: boolean; selected: boolean; shake: number;
  onTap: () => void; onDrop: (cx: number, cy: number) => Promise<boolean>;
}) {
  const pos = useRef(new Animated.ValueXY()).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const start = useRef<Rect | null>(null);
  const view = useRef<View>(null);
  const [dragging, setDragging] = useState(false);
  const handlers = useRef({ onTap, onDrop });
  handlers.current = { onTap, onDrop };

  useEffect(() => {
    if (!shake) return;
    Animated.sequence([-8, 8, -5, 0].map((v) => Animated.timing(shakeX, { toValue: v, duration: 80, useNativeDriver: false }))).start();
  }, [shake, shakeX]);

  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { view.current?.measureInWindow((x, y, w, h) => { start.current = { x, y, w, h }; }); },
    onPanResponderMove: (_e, g) => { if (Math.hypot(g.dx, g.dy) > 6) setDragging(true); pos.setValue({ x: g.dx, y: g.dy }); },
    onPanResponderRelease: (_e, g) => {
      const back = () => { setDragging(false); Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 6 }).start(); };
      if (Math.hypot(g.dx, g.dy) < 8) { pos.setValue({ x: 0, y: 0 }); setDragging(false); handlers.current.onTap(); return; }
      const r = start.current;
      if (!r) return back();
      void handlers.current.onDrop(r.x + r.w / 2 + g.dx, r.y + r.h / 2 + g.dy).then((ok) => { if (ok) { pos.setValue({ x: 0, y: 0 }); setDragging(false); } else back(); });
    },
    onPanResponderTerminate: () => { setDragging(false); Animated.spring(pos, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(); },
  })).current;

  if (hidden) return <View style={{ width: size, height: size }} />;
  return <Animated.View ref={view} {...responder.panHandlers} accessibilityRole="button" accessibilityLabel={card.say}
    style={[{ transform: [{ translateX: Animated.add(pos.x, shakeX) }, { translateY: pos.y }] }, dragging && styles.lifted]}>
    <CardFace pic={card.pic} size={size} state={selected ? "selected" : "idle"} />
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "space-evenly", gap: 10 },
  tray: { flexDirection: "row", gap: 14, justifyContent: "center", zIndex: 5 },
  bins: { flexDirection: "row", gap: 20, justifyContent: "center" },
  bin: { borderRadius: 26, borderWidth: 3, borderStyle: "dashed", borderColor: "#7FB2F0", backgroundColor: "rgba(255,255,255,0.8)", padding: 8, alignItems: "center" },
  binHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  binLabel: { ...playType.title, fontSize: 22, color: play.ink, flexShrink: 1 },
  inside: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 2 },
  lifted: { zIndex: 50, elevation: 12, shadowColor: play.shadow, shadowOpacity: 0.3, shadowRadius: 14 },
});
