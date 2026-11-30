import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from "react-native-svg";
import { COLORS } from "../colors";
import type { Balloon, PopRound } from "../engine/types";
import { playType } from "../../ui/typography";
import { play } from "../theme";
import { speak } from "../voice";

type Props = { round: PopRound; width: number; height: number; onSolved: () => void };

const BW = 78; // balloon width
const BH = 118; // balloon + string height

/**
 * Balloon game (Nam 30/11/2026). Balloons drift up slowly; one that leaves the top comes back from the
 * bottom, so nothing is ever missed for good. No timer and no losing: the round ends when every
 * right balloon has been caught. Speed (round.seconds) is what changes between levels.
 */
export function PopBoard({ round, width, height, onSolved }: Props) {
  const [popped, setPopped] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  useEffect(() => { setPopped([]); setDone(false); }, [round]);
  const need = round.answers.length;
  const lanes = round.balloons.length;
  // The right edge stays free for the "Đã bắt" counter.
  const laneW = Math.max(BW + 4, (width - 130) / lanes);

  const tap = (b: Balloon): boolean => {
    if (done || popped.includes(b.id)) return false;
    if (!round.answers.includes(b.id)) {
      void speak("Chưa đúng rồi. Con thử lại nhé.");
      return false;
    }
    const next = [...popped, b.id];
    setPopped(next);
    if (next.length >= need) {
      setDone(true);
      void speak(round.praise).then(onSolved);
    } else void speak(`Đúng rồi, ${b.say}!`);
    return true;
  };

  return <View style={{ width, height, overflow: "hidden" }}>
    {round.balloons.map((b, i) => <FloatingBalloon key={`${b.id}`} balloon={b} index={i}
      left={10 + i * laneW + (laneW - BW) / 2} height={height} seconds={round.seconds} gone={popped.includes(b.id)} onTap={tap} />)}
    <View style={styles.count} pointerEvents="none">
      <Text style={styles.countText}>Đã bắt: {popped.length} / {need}</Text>
    </View>
  </View>;
}

function FloatingBalloon({ balloon, index, left, height, seconds, gone, onTap }: {
  balloon: Balloon; index: number; left: number; height: number; seconds: number; gone: boolean; onTap: (b: Balloon) => boolean;
}) {
  const t = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  // Balloons start spread out over the screen so the first ones are reachable right away.
  const start = useMemo(() => (index * 0.618034) % 1, [index]);
  useEffect(() => {
    let alive = true;
    const run = (from: number) => {
      t.setValue(from);
      Animated.timing(t, { toValue: 1, duration: seconds * 1000 * (1 - from), easing: Easing.linear, useNativeDriver: false })
        .start(({ finished }) => { if (alive && finished) run(0); });
    };
    run(start);
    return () => { alive = false; t.stopAnimation(); };
  }, [t, seconds, start]);
  useEffect(() => {
    if (gone) Animated.timing(pop, { toValue: 1, duration: 260, useNativeDriver: false }).start();
    else pop.setValue(0);
  }, [gone, pop]);

  const top = t.interpolate({ inputRange: [0, 1], outputRange: [height + 10, -BH - 10] });
  const sway = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 8, 0, -8, 0] });
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const opacity = pop.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.4, 0] });
  const hex = COLORS[balloon.color].hex;
  return <Animated.View style={[styles.balloon, { left, top, opacity, transform: [{ translateX: sway }, { scale }] }]} pointerEvents={gone ? "none" : "auto"}>
    <Pressable accessibilityRole="button" accessibilityLabel={balloon.label ? `Bóng ${balloon.label}` : `Bóng ${COLORS[balloon.color].name}`}
      onPress={() => onTap(balloon)} hitSlop={6} style={{ width: BW, height: BH }}>
      <Svg width={BW} height={BH} viewBox="0 0 86 130">
        <Defs>
          <RadialGradient id={`g${balloon.id}`} cx="35%" cy="30%" r="70%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
            <Stop offset="0.28" stopColor={hex} />
            <Stop offset="1" stopColor={hex} />
          </RadialGradient>
        </Defs>
        <Path d="M43 98 Q38 112 46 128" stroke="#8A8A8A" strokeWidth={2} fill="none" />
        <Ellipse cx={43} cy={46} rx={38} ry={44} fill={`url(#g${balloon.id})`} />
        <Path d="M37 89 L49 89 L43 98 Z" fill={hex} />
      </Svg>
      {balloon.label ? <Text style={[styles.label, balloon.color === "trang" || balloon.color === "vang" ? styles.labelDark : null]}>{balloon.label}</Text> : null}
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  balloon: { position: "absolute", width: BW, height: BH },
  label: { position: "absolute", top: 14, left: 0, right: 0, textAlign: "center", ...playType.title, fontSize: 42, lineHeight: 52, color: "#FFFFFF", textShadowColor: "rgba(0,0,0,0.3)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 },
  labelDark: { color: play.ink, textShadowColor: "rgba(255,255,255,0.6)" },
  count: { position: "absolute", right: 6, top: 2, backgroundColor: "rgba(255,255,255,0.85)", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4 },
  countText: { ...playType.bodyBold, fontSize: 15, color: play.ink },
});
