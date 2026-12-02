import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { playType } from "../../ui/typography";
import { matchResult } from "../engine/judge";
import type { Card, MatchExplain, MatchRound, WordParts } from "../engine/types";
import { matchLine } from "../speech-lines";
import { speak } from "../voice";
import { CardFace, useWiggle, whyParts } from "./common";

type Props = { round: MatchRound; width: number; height: number; onSolved: () => void };

/** Template for "Ghép đôi": tap a card in one row, then its partner in the other row (either order). */
export function MatchBoard({ round, width, height, onSolved }: Props) {
  const [matched, setMatched] = useState<string[]>([]);
  const [selected, setSelected] = useState<{ row: "top" | "bottom"; id: string } | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => { setMatched([]); setSelected(null); setShown(null); }, [round]);

  const explainH = round.explain ? 58 : 0;
  const n = round.top.length;
  const size = Math.max(60, Math.min(118, (width - 20 * n) / n, (height - 30 - explainH) / 2));
  const isMatched = (row: "top" | "bottom", id: string) => (row === "top" ? matched.includes(id) : matched.some((t) => round.pairs[t] === id));

  /** Returns true when the tap was a wrong pairing (so the card shakes). */
  const tap = (row: "top" | "bottom", card: Card): boolean => {
    if (isMatched(row, card.id)) return false;
    if (!selected || selected.row === row) {
      setSelected({ row, id: card.id });
      void speak(card.say);
      return false;
    }
    const topId = row === "top" ? card.id : selected.id;
    const bottomId = row === "bottom" ? card.id : selected.id;
    const result = matchResult(round, matched, topId, bottomId);
    setSelected(null);
    if (result === "wrong") {
      if (round.wrong) {
        // Name both words so the child hears that they do not rhyme.
        const a = round.top.find((c) => c.id === topId)?.say ?? "";
        const b = round.bottom.find((c) => c.id === bottomId)?.say ?? "";
        const wrong = round.wrong;
        void speak(a).then(() => speak(b)).then(() => speak(wrong));
      } else void speak("Chưa đúng đôi rồi. Con thử lại nhé.");
      return true;
    }
    const next = [...matched, topId];
    setMatched(next);
    const top = round.top.find((c) => c.id === topId);
    const bottom = round.bottom.find((c) => c.id === bottomId);
    const why = round.explain?.[topId];
    if (why) setShown(topId);
    const line = why ? why.say : matchLine(top?.say ?? "", bottom?.say ?? "", result === "done");
    if (result === "done") void speak(line).then(onSolved);
    else void speak(line);
    return false;
  };

  return <View style={styles.wrap}>
    {(["top", "bottom"] as const).map((row) => <View key={row} style={styles.row}>
      {(row === "top" ? round.top : round.bottom).map((card) => <MatchCard key={card.id} card={card} size={size}
        state={isMatched(row, card.id) ? "ok" : selected?.row === row && selected.id === card.id ? "selected" : "idle"}
        onTap={() => tap(row, card)} />)}
    </View>)}
    {round.explain ? <View style={[styles.explain, { height: explainH }]}>
      {shown && round.explain[shown] ? <ExplainLine e={round.explain[shown]} /> : null}
    </View> : null}
  </View>;
}

function ExplainLine({ e }: { e: MatchExplain }) {
  if (e.words) return <Text style={styles.explainText}><Word w={e.words[0]} />{"  –  "}<Word w={e.words[1]} /></Text>;
  return <Text style={styles.explainText}>{whyParts(e.text ?? "").map((p, i) => <Text key={i} style={p.red ? styles.rhyme : undefined}>{p.text}</Text>)}</Text>;
}

/** The first sound in ink, the shared rhyme in a bright colour. */
function Word({ w }: { w: WordParts }) {
  return <Text>{w.onset}<Text style={styles.rhyme}>{w.rhyme}</Text></Text>;
}

function MatchCard({ card, size, state, onTap }: { card: Card; size: number; state: "ok" | "selected" | "idle"; onTap: () => boolean }) {
  const wiggle = useWiggle();
  return <Animated.View style={wiggle.style}>
    <Pressable accessibilityRole="button" accessibilityLabel={card.say} disabled={state === "ok"}
      onPress={() => { if (onTap()) wiggle.run(); }} style={({ pressed }) => [pressed && styles.pressed]}>
      <CardFace pic={state === "ok" && card.done ? card.done : card.pic} size={size} state={state} />
    </Pressable>
  </Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "space-evenly", alignItems: "center" },
  row: { flexDirection: "row", gap: 20, justifyContent: "center" },
  explain: { alignItems: "center", justifyContent: "center" },
  explainText: { ...playType.title, fontSize: 36, lineHeight: 46, color: "#1C2A5A", backgroundColor: "#FFFFFFE6", borderRadius: 20, paddingHorizontal: 24, overflow: "hidden" },
  rhyme: { color: "#E02424" },
  pressed: { transform: [{ scale: 0.95 }] },
});
