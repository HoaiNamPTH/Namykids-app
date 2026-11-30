import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { GameMeta } from "../catalog";
import { COLORS, type ColorId } from "../colors";
import { recordCompletion } from "../progress";
import { play } from "../theme";
import { PlayScreen, RoundButton } from "../ui";
import { playType } from "../../ui/typography";
import { foundationAssets } from "../../ui/foundation-assets";
import { speak, stopSpeaking } from "../voice";
import { PAINT_PICTURES, type PaintPicture } from "./pictures";

/**
 * Free colouring (Nam 30/11/2026). No levels: the child picks one of the pictures, then paints it.
 * A tap fills a whole part inside its outline. Paintings are kept on the device, so a picture stays
 * as the child left it; "Tô lại" clears it to start again.
 */
const KEY = "namykids.paint.v1";
type Fills = Record<string, Record<string, ColorId>>;

const PALETTE: ColorId[] = ["do", "cam", "vang", "xanh-la", "xanh-duong", "tim", "hong", "nau", "den", "trang"];
const INK = "#2A2A3A";

let saved: Fills = {};
let loaded: Promise<void> | null = null;
const loadFills = () => (loaded ??= AsyncStorage.getItem(KEY).then((raw) => { if (raw) saved = JSON.parse(raw) as Fills; }).catch(() => undefined));
const saveFills = (f: Fills) => { saved = f; void AsyncStorage.setItem(KEY, JSON.stringify(f)).catch(() => undefined); };

export function PaintGame({ game, onBack }: { game: GameMeta; onBack: () => void }) {
  const [fills, setFills] = useState<Fills>(saved);
  const [open, setOpen] = useState<PaintPicture | null>(null);
  useEffect(() => { void loadFills().then(() => setFills({ ...saved })); }, []);
  useEffect(() => {
    const t = setTimeout(() => void speak(game.intro), 350);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [game.intro]);

  const update = (id: string, next: Record<string, ColorId>) => {
    const all = { ...fills, [id]: next };
    setFills(all);
    saveFills(all);
  };

  if (open) {
    return <Painter picture={open} fills={fills[open.id] ?? {}} onChange={(f) => update(open.id, f)}
      onBack={() => { stopSpeaking(); setOpen(null); }} onDone={() => recordCompletion(game.id, 0)} />;
  }
  return <PlayScreen>
    <View style={styles.top}>
      <RoundButton kind="back" label="Quay lại" onPress={onBack} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Nghe lại: ${game.intro}`} onPress={() => void speak(game.intro)} style={styles.question}>
        <Text numberOfLines={1} style={styles.questionText}>Con chọn tranh để tô nhé</Text>
      </Pressable>
    </View>
    <ScrollView contentContainerStyle={styles.grid}>
      {PAINT_PICTURES.map((p) => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name}
        onPress={() => { setOpen(p); void speak(`${p.name}! Con chọn màu rồi chạm vào tranh để tô nhé.`); }}
        style={({ pressed }) => [styles.thumb, pressed && { transform: [{ scale: 0.96 }] }]}>
        <Drawing picture={p} fills={fills[p.id] ?? {}} size={96} />
        <Text style={styles.thumbName} numberOfLines={1}>{p.name}</Text>
      </Pressable>)}
    </ScrollView>
  </PlayScreen>;
}

function Drawing({ picture, fills, size, onTap }: { picture: PaintPicture; fills: Record<string, ColorId>; size: number; onTap?: (part: string) => void }) {
  return <Svg width={size} height={size} viewBox="0 0 200 200">
    {picture.parts.map((part) => <Path key={part.id} d={part.d} fill={fills[part.id] ? COLORS[fills[part.id] as ColorId].hex : "#FFFFFF"}
      stroke={INK} strokeWidth={4} strokeLinejoin="round" onPress={onTap ? () => onTap(part.id) : undefined} />)}
    {(picture.lines ?? []).map((line, i) => <Path key={`l${i}`} d={line.d} fill={line.fill ?? "none"} stroke={INK}
      strokeWidth={line.width ?? 4} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />)}
  </Svg>;
}

function Painter({ picture, fills, onChange, onBack, onDone }: {
  picture: PaintPicture; fills: Record<string, ColorId>; onChange: (f: Record<string, ColorId>) => void; onBack: () => void; onDone: () => void;
}) {
  const [color, setColor] = useState<ColorId>("do");
  const complete = (f: Record<string, ColorId>) => picture.parts.every((p) => f[p.id]);
  const tap = (part: string) => {
    const next = { ...fills, [part]: color };
    onChange(next);
    if (complete(next) && !complete(fills)) {
      onDone();
      void speak("Đẹp quá! Con tô xong bức tranh rồi.");
    }
  };
  return <PlayScreen>
    <View style={styles.top}>
      <RoundButton kind="back" label="Chọn tranh khác" onPress={onBack} />
      <View style={styles.question}><Text numberOfLines={1} style={styles.questionText}>{picture.name}</Text></View>
    </View>
    <View style={styles.stage}>
      <View style={styles.guide}>
        <Image accessible={false} source={foundationAssets.namiGuide} resizeMode="contain" style={styles.nami} />
        <Pressable accessibilityRole="button" accessibilityLabel="Tô lại từ đầu" onPress={() => { onChange({}); void speak("Mình tô lại từ đầu nhé!"); }}
          style={({ pressed }) => [styles.again, pressed && { opacity: 0.8 }]}>
          <Text style={styles.againText}>Tô lại</Text>
        </Pressable>
      </View>
      <View style={styles.canvas}><Drawing picture={picture} fills={fills} size={270} onTap={tap} /></View>
      <View style={styles.palette}>
        {PALETTE.map((c) => <Pressable key={c} accessibilityRole="button" accessibilityLabel={COLORS[c].name} accessibilityState={{ selected: c === color }}
          onPress={() => { setColor(c); void speak(COLORS[c].name); }}
          style={[styles.swatch, { backgroundColor: COLORS[c].hex }, c === "trang" && styles.swatchWhite, c === color && styles.swatchOn]} />)}
      </View>
    </View>
  </PlayScreen>;
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingTop: 8 },
  question: { flex: 1, minHeight: 50, borderRadius: 25, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  questionText: { ...playType.title, fontSize: 28, color: play.ink },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10, padding: 12 },
  thumb: { width: 118, alignItems: "center", paddingVertical: 6, backgroundColor: "#FFFDF7", borderRadius: 20, borderBottomWidth: 6, borderBottomColor: "#E9E2D3" },
  thumbName: { ...playType.bodyBold, fontSize: 13, color: play.ink, marginTop: 2 },
  stage: { flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 12 },
  guide: { width: 120, alignItems: "center", gap: 6 },
  nami: { width: 104, height: 170 },
  again: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20, backgroundColor: "#FFFFFF", borderBottomWidth: 4, borderBottomColor: "#E9E2D3" },
  againText: { ...playType.bodyBold, fontSize: 16, color: play.ink },
  canvas: { flex: 1, height: 300, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFDF7", borderRadius: 26, borderBottomWidth: 8, borderBottomColor: "#E9E2D3", marginHorizontal: 10 },
  palette: { width: 96, flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  swatch: { width: 38, height: 38, borderRadius: 19, borderWidth: 3, borderColor: "rgba(255,255,255,0.9)" },
  swatchWhite: { borderColor: "#C9D1DF" },
  swatchOn: { borderWidth: 4, borderColor: play.ink, transform: [{ scale: 1.15 }] },
});
