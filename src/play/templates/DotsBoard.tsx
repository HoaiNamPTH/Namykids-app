import { useEffect, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import Svg, { Polyline } from "react-native-svg";
import { playType } from "../../ui/typography";
import type { DotsRound } from "../engine/types";
import { ITEMS } from "../items";
import { play } from "../theme";
import { speak } from "../voice";
import { NUMBER_WORDS } from "../content/math";
import { useWiggle } from "./common";

type Props = { round: DotsRound; width: number; height: number; onSolved: () => void; onRight?: () => void };

/**
 * Nối chấm thành hình (plan 30/11/2026). Tap the dots in order 1, 2, 3...; each tap draws a line and Nami counts.
 * After the last dot the line closes and the picture fades in.
 */
export function DotsBoard({ round, width, height, onSolved, onRight }: Props) {
  const [next, setNext] = useState(0);
  const [reveal] = useState(() => new Animated.Value(0));
  useEffect(() => { setNext(0); reveal.setValue(0); }, [round, reveal]);
  const size = Math.min(width * 0.9, height - 8);
  const n = round.points.length;
  const done = next >= n;
  const at = ([x, y]: readonly [number, number]) => [(x / 100) * size, (y / 100) * size] as const;
  const drawn = round.points.slice(0, Math.max(next, 0)).concat(done ? [round.points[0] as readonly [number, number]] : []);

  const tap = (i: number): boolean => {
    if (done) return true;
    if (i !== next) { void speak("Chưa đúng rồi. Con tìm số tiếp theo nhé."); return false; }
    const k = i + 1;
    setNext(k);
    if (k >= n) {
      onRight?.();
      Animated.timing(reveal, { toValue: 1, duration: 700, useNativeDriver: false }).start();
      void speak(round.praise).then(onSolved);
    } else void speak(NUMBER_WORDS[k] ?? String(k));
    return true;
  };

  return <View style={styles.wrap}>
    <View style={[styles.paper, { width: size, height: size }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: reveal, alignItems: "center", justifyContent: "center" }]}>
        <Image accessible={false} source={ITEMS[round.item].image as ImageSourcePropType} resizeMode="contain" style={{ width: size * 0.7, height: size * 0.7 }} />
      </Animated.View>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Polyline points={drawn.map((p) => at(p).join(",")).join(" ")} fill="none" stroke="#1D6FF2" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      {round.points.map((p, i) => <Dot key={i} n={i + 1} x={at(p)[0]} y={at(p)[1]} hit={Math.max(44, size * 0.11)} state={i < next ? "done" : i === next ? "next" : "wait"} onTap={() => tap(i)} />)}
    </View>
  </View>;
}

function Dot({ n, x, y, hit, state, onTap }: { n: number; x: number; y: number; hit: number; state: "done" | "next" | "wait"; onTap: () => boolean }) {
  const wiggle = useWiggle();
  const d = Math.max(22, hit * 0.42);
  return <Animated.View style={[{ position: "absolute", left: x - hit / 2, top: y - hit / 2, width: hit, height: hit }, wiggle.style]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Chấm số ${n}`} onPress={() => { if (!onTap()) wiggle.run(); }} style={styles.hit}>
      <View style={[styles.dot, { width: d, height: d, borderRadius: d }, state === "done" && styles.dotDone, state === "next" && styles.dotNext]} />
      <Text style={[styles.num, { fontSize: Math.max(15, d * 0.7) }]}>{n}</Text>
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  paper: { backgroundColor: "#FFFDF5", borderRadius: 24, borderWidth: 4, borderColor: "#FFFFFF", shadowColor: play.shadow, shadowOpacity: 0.18, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  hit: { flex: 1, alignItems: "center", justifyContent: "center" },
  dot: { backgroundColor: "#C9D1DF", borderWidth: 3, borderColor: "#FFFFFF" },
  dotDone: { backgroundColor: "#1D6FF2" },
  dotNext: { backgroundColor: "#F5A623", transform: [{ scale: 1.25 }] },
  num: { ...playType.title, position: "absolute", top: -4, right: -2, color: play.ink },
});
