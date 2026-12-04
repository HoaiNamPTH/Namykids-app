import { useRef } from "react";
import { Animated, Image, StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import type { Pic, ShapeId, StrokeId } from "../engine/types";
import { COLORS } from "../colors";
import { ITEMS } from "../items";
import { play } from "../theme";
import { playType } from "../../ui/typography";
import { foundationAssets } from "../../ui/foundation-assets";

/** Gentle side-to-side shake for a wrong answer. */
export function useWiggle() {
  const x = useRef(new Animated.Value(0)).current;
  const run = () => {
    x.setValue(0);
    Animated.sequence([
      Animated.timing(x, { toValue: -8, duration: 70, useNativeDriver: false }),
      Animated.timing(x, { toValue: 8, duration: 90, useNativeDriver: false }),
      Animated.timing(x, { toValue: -5, duration: 80, useNativeDriver: false }),
      Animated.timing(x, { toValue: 0, duration: 70, useNativeDriver: false }),
    ]).start();
  };
  return { style: { transform: [{ translateX: x }] }, run };
}

const SHADOW_INK = "#2E3354";

export function PicView({ pic, size }: { pic: Pic; size: number }) {
  if ("where" in pic) return <PlacedPic pic={pic} size={size} />;
  if ("color" in pic) {
    return <Image accessible={false} source={COLORS[pic.color].image as ImageSourcePropType} resizeMode="contain" style={{ width: size * 0.78, height: size * 0.78 }} />;
  }
  if ("blank" in pic) {
    // Uncoloured picture: a soft grey silhouette with a faint outline look.
    return <Image accessible={false} source={ITEMS[pic.item].image as ImageSourcePropType} resizeMode="contain" style={{ width: size * 0.86, height: size * 0.86, tintColor: "#C9D1DF" }} />;
  }
  if ("shadow" in pic) {
    // A flat dark silhouette with the same soft ground shadow as a normal picture.
    const s = size * 0.8;
    return <View style={{ width: s, height: s, alignItems: "center" }}>
      <View style={[styles.ground, { width: s * 0.62, height: s * 0.12, borderRadius: s, top: s * 0.9 }]} />
      <Image accessible={false} source={ITEMS[pic.item].image as ImageSourcePropType} resizeMode="contain" style={{ width: s, height: s, tintColor: SHADOW_INK }} />
    </View>;
  }
  if ("sign" in pic) {
    return <Text style={[styles.glyph, { fontSize: size * 0.6, lineHeight: size * 0.75, color: play.ink }]}>{pic.sign}</Text>;
  }
  if ("count" in pic) return <CountPic item={pic.item} count={pic.count} size={size} />;
  if ("shape" in pic) return <ShapePic shape={pic.shape} size={size * 0.72} />;
  if ("stroke" in pic) return <StrokePic stroke={pic.stroke} size={size * 0.8} />;
  if ("item" in pic) {
    const s = pic.small ? size * 0.58 : size * 0.8;
    // A soft ground shadow under the picture, so objects sit in the scene like the Soft CGI art.
    return <View style={{ width: s, height: s, marginTop: pic.small ? size * 0.22 : 0, alignItems: "center" }}>
      <View style={[styles.ground, { width: s * 0.62, height: s * 0.12, borderRadius: s, top: s * 0.9 }]} />
      <Image accessible={false} source={ITEMS[pic.item].image as ImageSourcePropType} resizeMode="contain" style={{ width: s, height: s }} />
    </View>;
  }
  const fontSize = size * (pic.glyph.length > 1 ? 0.42 : 0.62);
  return <Text style={[styles.glyph, { fontSize, lineHeight: fontSize * 1.25 }]}>{pic.glyph}</Text>;
}

/** Up to 10 copies of one picture in neat rows, all fully visible so they can be counted. */
function CountPic({ item, count, size }: { item: keyof typeof ITEMS; count: number; size: number }) {
  const cols = count <= 2 ? count : count <= 4 ? 2 : count <= 6 ? 3 : count <= 8 ? 4 : 5;
  const rows = Math.ceil(count / cols);
  const each = Math.min((size * 0.98) / cols, (size * 0.98) / rows);
  return <View style={{ width: size, height: size, flexDirection: "row", flexWrap: "wrap", alignContent: "center", justifyContent: "center" }}>
    {Array.from({ length: count }, (_, i) => <Image key={i} accessible={false} source={ITEMS[item].image as ImageSourcePropType} resizeMode="contain" style={{ width: each, height: each }} />)}
  </View>;
}

const SHAPE_COLOR: Record<ShapeId, string> = { tron: "#F05A5A", vuong: "#3C8CF0", "tam-giac": "#F2B21B", "chu-nhat": "#2FB67C" };
function ShapePic({ shape, size }: { shape: ShapeId; size: number }) {
  const c = SHAPE_COLOR[shape];
  if (shape === "tam-giac") {
    return <View style={{ width: 0, height: 0, borderLeftWidth: size / 2, borderRightWidth: size / 2, borderBottomWidth: size * 0.88, borderLeftColor: "transparent", borderRightColor: "transparent", borderBottomColor: c }} />;
  }
  const w = size, h = shape === "chu-nhat" ? size * 0.58 : size;
  return <View style={{ width: w, height: h, borderRadius: shape === "tron" ? size : size * 0.1, backgroundColor: c, borderBottomWidth: 6, borderBottomColor: "rgba(0,0,0,0.15)" }} />;
}

/** The kindergarten strokes, drawn in a 100 x 140 box like the letters they build (x-height 50..110). */
export const STROKE_PATHS: Record<StrokeId, string> = {
  "cong-tron": "M 50 50 A 26 30 0 1 0 50 110 A 26 30 0 1 0 50 50",
  "cong-trai": "M 72 60 A 26 30 0 1 0 72 100",
  "so-ngan": "M 50 50 L 50 110",
  "so-dai": "M 50 12 L 50 110",
  "so-xuong": "M 50 50 L 50 138",
  moc: "M 50 50 L 50 102 Q 51 112 62 110",
  ngang: "M 28 50 L 72 50",
  "xien-trai": "M 28 50 L 50 110",
  "xien-phai": "M 50 110 L 72 50",
  cham: "M 50 28 L 50 29",
};

function StrokePic({ stroke, size }: { stroke: StrokeId; size: number }) {
  return <Svg width={size * 0.72} height={size} viewBox="0 0 100 140">
    {stroke === "cham" ? <Circle cx={50} cy={30} r={13} fill="#E2622B" /> :
      <Path d={STROKE_PATHS[stroke]} stroke="#E2622B" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
  </Svg>;
}

const img = (pic: { item: keyof typeof ITEMS }) => ITEMS[pic.item].image as ImageSourcePropType;

/** Positions game: the big picture (`on`) with a small one on top of / under / inside / beside it. */
function PlacedPic({ pic, size }: { pic: Extract<Pic, { where: unknown }>; size: number }) {
  const big = size * 0.66;
  const small = size * (pic.where === "trong" ? 0.26 : 0.32);
  const bigTop = pic.where === "tren" ? size * 0.3 : pic.where === "duoi" ? size * 0.04 : size * 0.17;
  const bigLeft = pic.where === "canh" ? size * 0.04 : (size - big) / 2 - size * 0.04;
  const place: Record<typeof pic.where, { left: number; top: number }> = {
    tren: { left: (size - small) / 2 - size * 0.04, top: bigTop - small * 0.78 },
    duoi: { left: (size - small) / 2 - size * 0.04, top: bigTop + big - small * 0.62 },
    trong: { left: (size - small) / 2 - size * 0.04, top: bigTop + big * 0.5 },
    canh: { left: bigLeft + big - size * 0.02, top: bigTop + big - small },
  };
  const under = pic.where === "duoi";
  const bigImg = <Image key="big" accessible={false} source={ITEMS[pic.on].image as ImageSourcePropType} resizeMode="contain" style={{ position: "absolute", width: big, height: big, left: bigLeft, top: bigTop }} />;
  const smallImg = <Image key="small" accessible={false} source={img(pic)} resizeMode="contain" style={{ position: "absolute", width: small, height: small, ...place[pic.where] }} />;
  return <View style={{ width: size, height: size }}>{under ? [smallImg, bigImg] : [bigImg, smallImg]}</View>;
}

export type CardState = "idle" | "selected" | "ok" | "dim";

const FRAMES = [foundationAssets.tileGreen, foundationAssets.tilePurple, foundationAssets.tileRed];

export function CardFace({ pic, size, state = "idle", style }: { pic: Pic; size: number; state?: CardState; style?: StyleProp<ViewStyle> }) {
  // Letters sit in the approved Soft CGI letter tiles; the frame colour follows the letter.
  if ("sign" in pic) {
    return <View style={[{ width: size * 0.6, height: size, alignItems: "center", justifyContent: "center" }, style]}><PicView pic={pic} size={size} /></View>;
  }
  if ("glyph" in pic) {
    const frame = FRAMES[((pic.glyph.charCodeAt(0) || 0) >> 2) % FRAMES.length];
    return <View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, state === "dim" && styles.dim, style]}>
      <Image accessible={false} source={frame as ImageSourcePropType} resizeMode="contain" style={{ position: "absolute", width: size, height: size }} />
      {state === "ok" || state === "selected" ? <View style={[styles.ring, { width: size * 0.9, height: size * 0.9, borderRadius: size * 0.2 }, state === "ok" ? styles.ringOk : styles.ringSel]} /> : null}
      <PicView pic={pic} size={size * 0.92} />
    </View>;
  }
  return <View style={[styles.card, { width: size, height: size, borderRadius: size * 0.2 }, state === "selected" && styles.selected, state === "ok" && styles.ok, state === "dim" && styles.dim, style]}>
    <PicView pic={pic} size={size} />
  </View>;
}

/** Short spoken caption under the top bar, for grown-ups watching; the child listens. */
export function Caption({ text }: { text: string }) {
  return <View style={styles.caption}><Text numberOfLines={2} style={styles.captionText}>{text}</Text></View>;
}

export function RoundDots({ total, done }: { total: number; done: number }) {
  return <View style={styles.dots}>{Array.from({ length: total }, (_, i) => <View key={i} style={[styles.dot, i < done && styles.dotOn]} />)}</View>;
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#FFFDF7", alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "#FFFFFF", borderBottomWidth: 8, borderBottomColor: "#E9E2D3", shadowColor: play.shadow, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  ground: { position: "absolute", backgroundColor: "rgba(28,42,90,0.13)" },
  selected: { borderColor: play.sun, borderBottomColor: "#E0A800", backgroundColor: "#FFF8DC" },
  ok: { borderColor: play.leaf, borderBottomColor: "#1E8A5C", backgroundColor: "#E3F8EA" },
  dim: { opacity: 0.35 },
  ring: { position: "absolute", borderWidth: 4 },
  ringOk: { borderColor: play.leaf },
  ringSel: { borderColor: play.sun },
  glyph: { ...playType.title, color: play.ink, textAlign: "center" },
  caption: { alignSelf: "center", maxWidth: "80%", backgroundColor: "rgba(255,255,255,0.88)", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  captionText: { ...playType.body, fontSize: 14, lineHeight: 18, color: play.ink, textAlign: "center" },
  dots: { flexDirection: "row", gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.9)" },
  dotOn: { backgroundColor: play.leaf },
});

/** The explanation line; parts between asterisks are the key words, shown in red. */
export function whyParts(text: string): { text: string; red: boolean }[] {
  return text.split("*").map((part, i) => ({ text: part, red: i % 2 === 1 })).filter((p) => p.text !== "");
}
