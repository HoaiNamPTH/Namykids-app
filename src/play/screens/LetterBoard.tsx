import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { playType } from "../../ui/typography";
import type { GameMeta } from "../catalog";
import { traceOne } from "../content/alphabet";
import { ALPHABET } from "../content/letters";
import type { GameContent, Level } from "../engine/types";
import { STYLE_BUTTONS } from "../templates/TraceBoard";
import { play } from "../theme";
import { setTraceStyle, useTraceMemory } from "../trace-memory";
import { PlayScreen, RoundButton } from "../ui";
import { speak, stopSpeaking } from "../voice";
import { GamePlayer } from "./GamePlayer";

/**
 * Tô chữ (Nam 02/12/2026): all 29 letters on one board. The child taps the letter to trace (a green tick
 * marks the ones done), or "Tô ngẫu nhiên" for a play of four letters picked for the level.
 */
export function TraceGame({ game, content, startLevel, onBack }: { game: GameMeta; content: GameContent; startLevel: Level; onBack: () => void }) {
  const [playing, setPlaying] = useState<{ content: GameContent; key: string } | null>(null);
  if (playing) {
    const back = () => { stopSpeaking(); setPlaying(null); };
    return <GamePlayer key={playing.key} game={game} content={playing.content} startLevel={startLevel} onBack={back} onOtherGame={back}
      onFinished={playing.key === "random" ? undefined : back} />;
  }
  return <LetterBoard game={game} onBack={onBack}
    onPick={(l) => setPlaying({ content: traceOne(l), key: l })}
    onRandom={() => setPlaying({ content, key: "random" })} />;
}

function LetterBoard({ game, onBack, onPick, onRandom }: { game: GameMeta; onBack: () => void; onPick: (letter: string) => void; onRandom: () => void }) {
  const memory = useTraceMemory();
  useEffect(() => {
    const t = setTimeout(() => void speak(game.intro), 400);
    return () => { clearTimeout(t); stopSpeaking(); };
  }, [game.intro]);
  const shown = (L: string) => (memory.style === "upper" ? L : L.toLowerCase());

  return <PlayScreen>
    <View style={styles.top}>
      <RoundButton kind="back" label="Quay lại" onPress={onBack} />
      <Pressable accessibilityRole="button" accessibilityLabel={`Nghe lại: ${game.intro}`} onPress={() => void speak(game.intro)} style={styles.question}>
        <Text style={styles.questionText}>Con chọn chữ để tô</Text>
      </Pressable>
      <View style={styles.picker}>
        {STYLE_BUTTONS.map((b) => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.say} accessibilityState={{ selected: memory.style === b.id }}
          hitSlop={4} onPress={() => setTraceStyle(b.id)} style={({ pressed }) => [styles.pick, memory.style === b.id && styles.pickOn, pressed && { opacity: 0.8 }]}>
          <Text style={[styles.pickText, memory.style === b.id && styles.pickTextOn]}>{b.label}</Text>
        </Pressable>)}
      </View>
    </View>
    <View style={styles.grid}>
      {ALPHABET.map((L) => {
        const l = L.toLowerCase();
        const done = memory.traced.includes(l);
        return <Pressable key={L} accessibilityRole="button" accessibilityLabel={`Tô chữ ${l}${done ? ", đã tô" : ""}`} onPress={() => onPick(l)}
          style={({ pressed }) => [styles.tile, done && styles.tileDone, pressed && { transform: [{ scale: 0.94 }] }]}>
          <Text style={styles.tileText}>{shown(L)}</Text>
          {done ? <View style={styles.tick}><Text style={styles.tickText}>✓</Text></View> : null}
        </Pressable>;
      })}
    </View>
    <View style={styles.bottom}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tô ngẫu nhiên" onPress={onRandom}
        style={({ pressed }) => [styles.random, pressed && { transform: [{ scale: 0.96 }] }]}>
        <Text style={styles.randomText}>Tô ngẫu nhiên</Text>
      </Pressable>
    </View>
  </PlayScreen>;
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54 },
  question: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", borderRadius: 27, backgroundColor: "rgba(255,255,255,0.92)" },
  questionText: { ...playType.title, fontSize: 24, color: play.ink },
  picker: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.9)" },
  pick: { minWidth: 44, minHeight: 36, paddingHorizontal: 10, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  pickOn: { backgroundColor: play.leaf },
  pickText: { ...playType.bodyBold, fontSize: 17, color: play.ink },
  pickTextOn: { color: "#FFFFFF" },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 8, paddingHorizontal: 8 },
  tile: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF",
    borderBottomWidth: 4, borderBottomColor: "#DCE3EF" },
  tileDone: { backgroundColor: "#E4F8EE", borderBottomColor: "#9BDDBB" },
  tileText: { ...playType.title, fontSize: 30, lineHeight: 36, color: play.ink },
  tick: { position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: play.leaf, alignItems: "center", justifyContent: "center" },
  tickText: { ...playType.bodyBold, color: "#FFFFFF", fontSize: 13 },
  bottom: { alignItems: "center", paddingBottom: 4 },
  random: { minHeight: 50, paddingHorizontal: 28, borderRadius: 25, justifyContent: "center", backgroundColor: play.blue, borderBottomWidth: 5, borderBottomColor: "#0F52C0" },
  randomText: { ...playType.title, fontSize: 19, color: "#FFFFFF" },
});
