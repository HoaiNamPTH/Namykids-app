import { Fragment, useEffect, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { foundationAssets } from "../../ui/foundation-assets";
import { playType } from "../../ui/typography";
import { chooseResult } from "../engine/judge";
import type { Card, ChooseRound } from "../engine/types";
import { onVersePlace, readVerse, type VersePlace } from "../verse-reader";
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

  const [reading, setReading] = useState<VersePlace>({ line: -1, word: -1 });
  useEffect(() => onVersePlace(setReading), []);

  const verse = round.verse;
  const counting = !!round.scene && "count" in round.scene;
  const side = verse ? Math.min(480, width * 0.6) + 24 : listen || round.scene ? Math.min(counting ? 230 : 150, height * (counting ? 0.85 : 0.55)) + 24 : 0;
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
    {verse ? <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại bài đồng dao" onPress={() => void readVerse(verse, round.prompt)}
      style={({ pressed }) => [styles.verse, { width: side - 24, maxHeight: height }, pressed && styles.pressed]}>
      {verse.map((line, i) => <Text key={i}
        style={[styles.verseLine, { fontSize: verseFont(verse, side - 24, height), lineHeight: verseFont(verse, side - 24, height) * 1.35 }, reading.line === i && styles.verseNow]}>
        {/* Nam 04/12/2026: the word Vita is saying lights up inside the line being read. */}
        {verseWords(line).map((word, j) => <Fragment key={j}>{j > 0 ? " " : ""}<Text style={reading.line === i && reading.word === j ? styles.wordNow : undefined}>{word}</Text></Fragment>)}
      </Text>)}
    </Pressable> : round.scene ? <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại" onPress={() => void sayThenSound(round.prompt, round.sound)}
      style={({ pressed }) => [styles.bigSpeaker, styles.scene, { width: side - 24, height: side - 24, borderRadius: (side - 24) * 0.2 }, pressed && styles.pressed]}>
      <PicView pic={round.scene} size={side - 40} />
    </Pressable> : listen ? <Pressable accessibilityRole="button" accessibilityLabel="Nghe lại" onPress={() => void sayThenSound(round.prompt, round.sound)}
      style={({ pressed }) => [styles.bigSpeaker, { width: side - 24, height: side - 24, borderRadius: side }, pressed && styles.pressed]}>
      <Image accessible={false} source={foundationAssets.speaker} resizeMode="contain" style={styles.fill} />
    </Pressable> : null}
    <View style={[styles.cards, { width: perRow * (size + 16) }]}>
      {round.cards.map((card) => <ChoiceCard key={card.id} card={card} size={size} ok={found.includes(card.id)} dim={locked && !found.includes(card.id)} onTap={tap} />)}
    </View>
  </View>;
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

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24 },
  bigSpeaker: { backgroundColor: "#FFFFFF", padding: 8, shadowColor: "#1C2A5A", shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  verse: { backgroundColor: "#FFFDF5", borderRadius: 24, paddingVertical: 14, paddingHorizontal: 18, gap: 4, shadowColor: "#1C2A5A", shadowOpacity: 0.15, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  verseLine: { ...playType.title, color: "#5B6380", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  verseNow: { color: "#1C2A5A", backgroundColor: "#FFF3C4" },
  wordNow: { color: "#E2541B", backgroundColor: "#FFD45C" },
  scene: { alignItems: "center", justifyContent: "center" },
  cards: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 16 },
  fill: { width: "100%", height: "100%" },
  pressed: { transform: [{ scale: 0.95 }] },
});
