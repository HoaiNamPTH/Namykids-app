import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { playType } from "../../ui/typography";
import type { SceneMark, SceneRound } from "../engine/types";
import { ITEMS } from "../items";
import { play } from "../theme";
import { speak } from "../voice";
import { useWiggle } from "./common";
import { Animated } from "react-native";

type Props = { round: SceneRound; width: number; height: number; onSolved: () => void; onRight?: () => void };

/**
 * Tìm chữ trong tranh lớn. One big picture with letters tucked in among the things; the child taps every
 * letter Nami asks for. Found letters get a green ring. Positions are in percent of the picture, so the
 * same scene fits any screen.
 */
export function SceneBoard({ round, width, height, onSolved, onRight }: Props) {
  const [found, setFound] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  useEffect(() => { setFound([]); setDone(false); }, [round]);
  const w = Math.min(width, height * 1.9);
  const h = Math.min(height, w / 1.6);
  const unit = Math.min(w, h * 1.6) / 100;

  const tap = (m: SceneMark): boolean => {
    if (done || found.includes(m.id)) return true;
    if (!round.answers.includes(m.id)) {
      void speak("Chưa đúng rồi. Con thử lại nhé.");
      return false;
    }
    const next = [...found, m.id];
    setFound(next);
    if (next.length >= round.answers.length) {
      setDone(true);
      onRight?.();
      void speak(round.praise).then(onSolved);
    } else void speak(`Đúng rồi, ${m.say}!`);
    return true;
  };

  return <View style={styles.wrap}>
    <View style={[styles.scene, { width: w, height: h, backgroundColor: round.sky }]}>
      <View style={[styles.ground, { backgroundColor: round.ground }]} />
      {round.things.map((t, i) => {
        const s = t.size * unit;
        return <Image key={i} accessible={false} source={ITEMS[t.item].image as ImageSourcePropType} resizeMode="contain"
          style={{ position: "absolute", width: s, height: s, left: (t.x / 100) * w - s / 2, top: (t.y / 100) * h - s / 2 }} />;
      })}
      {round.marks.map((m) => <Mark key={m.id} mark={m} w={w} h={h} unit={unit} ok={found.includes(m.id)} onTap={tap} />)}
      <View style={styles.counter}><Text style={styles.counterText}>{found.length}/{round.answers.length}</Text></View>
    </View>
  </View>;
}

function Mark({ mark, w, h, unit, ok, onTap }: { mark: SceneMark; w: number; h: number; unit: number; ok: boolean; onTap: (m: SceneMark) => boolean }) {
  const wiggle = useWiggle();
  const s = mark.size * unit;
  const hit = Math.max(48, s * 1.3);
  return <Animated.View style={[{ position: "absolute", left: (mark.x / 100) * w - hit / 2, top: (mark.y / 100) * h - hit / 2, width: hit, height: hit }, wiggle.style]}>
    <Pressable accessibilityRole="button" accessibilityLabel={ok ? mark.say : mark.item ? "Đồ vật trong tranh" : "Chữ trong tranh"} onPress={() => { if (!onTap(mark)) wiggle.run(); }}
      style={({ pressed }) => [styles.hit, pressed && { transform: [{ scale: 0.92 }] }]}>
      {ok ? <View style={[styles.ring, { width: s * 1.15, height: s * 1.15, borderRadius: s }]} /> : null}
      {mark.item ? <Image accessible={false} source={ITEMS[mark.item].image as ImageSourcePropType} resizeMode="contain"
        style={{ width: s, height: s, transform: [{ rotate: `${mark.tilt}deg` }] }} />
        : <Text style={[styles.letter, { fontSize: s, lineHeight: s * 1.2, color: mark.color, transform: [{ rotate: `${mark.tilt}deg` }] }]}>{mark.label}</Text>}
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  scene: { borderRadius: 26, overflow: "hidden", borderWidth: 4, borderColor: "#FFFFFF", shadowColor: play.shadow, shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  ground: { position: "absolute", left: 0, right: 0, bottom: 0, height: "42%", borderTopLeftRadius: 60, borderTopRightRadius: 120 },
  hit: { flex: 1, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", borderWidth: 4, borderColor: play.leaf, backgroundColor: "rgba(255,255,255,0.75)" },
  letter: { ...playType.title, textShadowColor: "#FFFFFF", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 4 },
  counter: { position: "absolute", left: 10, top: 8, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 14, paddingHorizontal: 10, paddingVertical: 2 },
  counterText: { ...playType.title, fontSize: 18, color: play.ink },
});
