import { Fragment, useEffect, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { foundationAssets } from "../../ui/foundation-assets";
import { playType } from "../../ui/typography";
import { chooseResult } from "../engine/judge";
import type { Card, ChooseRound } from "../engine/types";
import { ITEMS } from "../items";
import { onVersePlace, partOf, readVerse, VERSE_PART, type VersePlace } from "../verse-reader";
import { setVerseSpeed, useVerseSpeed, type VerseSpeed } from "../verse-speed";
import { verseWords } from "../verse-words";
import { playSound, sayThenSound, speak } from "../voice";
import { CardFace, PicView, useWiggle } from "./common";

type Props = { round: ChooseRound; width: number; height: number; listen: boolean; onSolved: () => void; /** Called as the round is solved, before the praise. */ onRight?: () => void };
type Outcome = ReturnType<typeof chooseResult>;

/** Template for "Nghe và chọn" (listen: big speaker on the left) and "Chạm chọn". */
export function ChooseBoard({ round, width, height, listen, onSolved, onRight }: Props) {
  const [found, setFound] = useState<string[]>([]);
  const [locked, setLocked] = useState(false);
  useEffect(() => { setFound([]); setLocked(false); }, [round]);

  const [place, setPlace] = useState<VersePlace | null>(null);
  useEffect(() => onVersePlace(setPlace), []);

  const verse = round.verse;
  // Nam 04/12/2026: a rhyme shows its name, then the part being read, and only at the end everything.
  const live = verse && place?.verse === verse ? place : null;
  const stage = !verse ? "done" : live ? live.stage : "title";
  if (verse && stage !== "done") {
    return <View style={styles.wrap}>
      <View style={[styles.verse, styles.stage, { width: width - 8, height: height - 8 }]}>
        {stage === "title" ? <Text style={[styles.title, { fontSize: bigFont([round.verseTitle ?? ""], width, height, 52) }]}>{round.verseTitle ?? ""}</Text>
          : <VersePart verse={verse} line={live?.line ?? 0} word={live?.word ?? -1} width={width} height={height} />}
        <SpeedSwitch corner />
      </View>
    </View>;
  }
  const counting = !!round.scene && "count" in round.scene;
  const shadow = !!round.scene && "shadow" in round.scene;
  // Counting and shadows need a big picture to look at; other scenes are a small reminder.
  const big = counting || shadow;
  const side = verse ? Math.min(480, width * 0.6) + 24 : listen || round.scene ? Math.min(big ? 230 : 150, height * (big ? 0.85 : 0.55)) + 24 : 0;
  // "Bóng của ai?": once found, the shadow turns into the coloured picture.
  const scene = round.scene && "shadow" in round.scene && locked ? { item: round.scene.item } : round.scene;
  const n = round.cards.length;
  // A rhyme takes half the board, so its cards sit two by two.
  const perRow = verse ? Math.min(n, 2) : n <= 4 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const size = Math.max(64, Math.min(170, (width - side - 16 * perRow) / perRow, (height - 16 * rows) / rows));

  const tap = (card: Card): Outcome | null => {
    if (locked) return null;
    const result = chooseResult(round, found, card.id);
    if (result === "wrong") {
      void speak(card.nope ?? "Chưa đúng rồi. Con thử lại nhé.").then(() => sayThenSound(round.prompt, round.sound));
    } else if (result === "done") {
      setFound([...found, card.id]);
      setLocked(true);
      onRight?.();
      const lines = round.sayEach ? [`Đúng rồi, ${card.say}!`, ...(round.then ?? [])] : [round.praise];
      void lines.reduce((p, line) => p.then(() => speak(line)), Promise.resolve()).then(() => playSound(round.sound)).then(onSolved);
    } else if (result === "correct") {
      setFound([...found, card.id]);
      void speak(`Đúng rồi, ${card.say}!`);
    }
    return result;
  };

  return <View style={styles.wrap}>
    {verse ? <View style={[styles.verse, { width: side - 24, maxHeight: height }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại bài đồng dao" onPress={() => void readVerse(verse, round.prompt)}
        style={({ pressed }) => [pressed && styles.pressed]}>
        {verse.map((line, i) => <Text key={i}
          style={[styles.verseLine, { fontSize: verseFont(verse, side - 24, height - 50), lineHeight: verseFont(verse, side - 24, height - 50) * 1.35 }]}>{line}</Text>)}
      </Pressable>
      <SpeedSwitch />
    </View> : round.scene ? <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại" onPress={() => void sayThenSound(round.prompt, round.sound)}
      style={({ pressed }) => [styles.bigSpeaker, styles.scene, { width: side - 24, height: side - 24, borderRadius: (side - 24) * 0.2 }, pressed && styles.pressed]}>
      {scene ? <PicView pic={scene} size={side - 40} /> : null}
    </Pressable> : listen ? <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại" onPress={() => void sayThenSound(round.prompt, round.sound)}
      style={({ pressed }) => [styles.bigSpeaker, { width: side - 24, height: side - 24, borderRadius: side }, pressed && styles.pressed]}>
      <Image accessible={false} source={foundationAssets.speaker} resizeMode="contain" style={styles.fill} />
    </Pressable> : null}
    <View style={[styles.cards, { width: perRow * (size + 16) }]}>
      {round.cards.map((card) => <ChoiceCard key={card.id} card={card} size={size} ok={found.includes(card.id)} dim={locked && !found.includes(card.id)} onTap={tap} />)}
    </View>
  </View>;
}

/** The couplet being read, in big letters; the word Vita is saying changes colour (Nam 04/12/2026). */
function VersePart({ verse, line, word, width, height }: { verse: readonly string[]; line: number; word: number; width: number; height: number }) {
  const first = partOf(line) * VERSE_PART;
  const part = verse.slice(first, first + VERSE_PART);
  const fontSize = bigFont(part, width, height, 54);
  return <View style={styles.part}>
    {part.map((text, k) => <Text key={first + k} style={[styles.bigLine, { fontSize, lineHeight: fontSize * 1.4 }, first + k !== line && styles.bigLineWait]}>
      {verseWords(text).map((w, j) => <Fragment key={j}>{j > 0 ? " " : ""}<Text style={first + k === line && word === j ? styles.wordNow : undefined}>{w}</Text></Fragment>)}
    </Text>)}
  </View>;
}

/** As big as fits: the longest line on one row, room left for the speed buttons. */
function bigFont(lines: readonly string[], width: number, height: number, max: number): number {
  const longest = Math.max(1, ...lines.map((l) => l.length));
  return Math.max(18, Math.min(max, (height - 90) / (lines.length * 1.4), (width - 80) / (longest * 0.56)));
}

/** Nam 04/12/2026: two reading speeds. The turtle reads slowly, the rabbit at the usual speed. */
function SpeedSwitch({ corner = false }: { corner?: boolean }) {
  const speed = useVerseSpeed();
  const button = (value: VerseSpeed, item: "turtle" | "rabbit", label: string) => <Pressable key={value} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ selected: speed === value }} onPress={() => setVerseSpeed(value)}
    style={({ pressed }) => [styles.speed, speed === value && styles.speedOn, pressed && styles.pressed]}>
    <Image accessible={false} source={ITEMS[item].image as ImageSourcePropType} resizeMode="contain" style={styles.speedPic} />
    <Text style={styles.speedText}>{label === "Đọc chậm" ? "Chậm" : "Thường"}</Text>
  </Pressable>;
  return <View style={[styles.speeds, corner && styles.speedsCorner]}>{button("slow", "turtle", "Đọc chậm")}{button("normal", "rabbit", "Đọc bình thường")}</View>;
}

/** Big enough to read along, small enough that every line of the rhyme fits on one row. */
function verseFont(lines: readonly string[], width: number, height: number): number {
  const longest = Math.max(...lines.map((l) => l.length));
  return Math.max(13, Math.min(24, (height - 36) / (lines.length * 1.5), (width - 52) / (longest * 0.56)));
}

function ChoiceCard({ card, size, ok, dim, onTap }: { card: Card; size: number; ok: boolean; dim: boolean; onTap: (c: Card) => Outcome | null }) {
  const wiggle = useWiggle();
  return <Animated.View style={wiggle.style}>
    <Pressable accessibilityRole="button" accessibilityLabel={ok ? card.say : "Thẻ tranh"} disabled={ok}
      onPress={() => { if (onTap(card) === "wrong") wiggle.run(); }}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <CardFace pic={card.pic} size={size} state={ok ? "ok" : dim ? "dim" : "idle"} />
    </Pressable>
  </Animated.View>;
}

const GLOW = { textShadowColor: "rgba(255,255,255,0.95)", textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } };

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24 },
  bigSpeaker: { backgroundColor: "#FFFFFF", padding: 8, shadowColor: "#1C2A5A", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  // Nam 04/12/2026: no white box round the rhyme; a soft white glow keeps the words clear on the sky.
  verse: { paddingVertical: 14, paddingHorizontal: 18, gap: 4 },
  verseLine: { ...playType.title, color: "#1C2A5A", paddingHorizontal: 8, paddingVertical: 2, ...GLOW },
  stage: { alignItems: "center", justifyContent: "center", paddingTop: 40 },
  title: { ...playType.title, color: "#1C2A5A", textAlign: "center", ...GLOW },
  part: { alignItems: "center", gap: 6 },
  bigLine: { ...playType.title, color: "#1C2A5A", textAlign: "center", paddingHorizontal: 10, ...GLOW },
  bigLineWait: { color: "#5B6380", opacity: 0.6 },
  speeds: { flexDirection: "row", gap: 8, marginTop: 8, alignSelf: "flex-start" },
  speedsCorner: { position: "absolute", right: 14, top: 10, marginTop: 0 },
  speed: { flexDirection: "row", alignItems: "center", gap: 4, height: 40, borderRadius: 20, paddingLeft: 4, paddingRight: 12, backgroundColor: "#FFFFFF", borderWidth: 3, borderColor: "#E9E2D3" },
  speedOn: { borderColor: "#F2B21B", backgroundColor: "#FFF3C4" },
  speedPic: { width: 30, height: 30 },
  speedText: { ...playType.body, fontSize: 15, lineHeight: 20, color: "#1C2A5A" },
  // Nam 04/12/2026: only the colour of the word changes, no box behind it.
  wordNow: { color: "#E2541B" },
  scene: { alignItems: "center", justifyContent: "center" },
  cards: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 16 },
  fill: { width: "100%", height: "100%" },
  pressed: { transform: [{ scale: 0.95 }] },
});
