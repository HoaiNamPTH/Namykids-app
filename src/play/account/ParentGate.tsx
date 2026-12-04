import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { playType } from "../../ui/typography";
import { play } from "../theme";
import { checkParentGate, makeParentGate } from "./parent-gate";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "xoá", "0", "OK"] as const;

/** "Dành cho bố mẹ": shown before the parent area and before anything that leaves the app (Google, Apple sign-in). */
export function ParentGate({ onPass, onCancel, hint }: { onPass: () => void; onCancel?: () => void; hint?: string }) {
  const [q, setQ] = useState(() => makeParentGate());
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);

  const press = (k: (typeof KEYS)[number]) => {
    setWrong(false);
    if (k === "xoá") { setTyped((t) => t.slice(0, -1)); return; }
    if (k === "OK") {
      if (checkParentGate(q, typed)) { onPass(); return; }
      setWrong(true); setTyped(""); setQ(makeParentGate());
      return;
    }
    setTyped((t) => (t.length >= 2 ? t : t + k));
  };

  return <View style={styles.wrap}>
    <View style={styles.left}>
      <Text style={styles.label}>Dành cho bố mẹ</Text>
      <Text style={styles.q}>{q.text}</Text>
      <Text style={styles.hint}>{hint ?? "Bố mẹ gõ đáp án bằng số rồi bấm OK."}</Text>
      <View style={styles.answer}><Text style={styles.answerText}>{typed || " "}</Text></View>
      {wrong ? <Text style={styles.wrong}>Chưa đúng, bố mẹ thử câu khác nhé.</Text> : null}
      {onCancel ? <Pressable accessibilityRole="button" onPress={onCancel} style={styles.cancel}><Text style={styles.cancelText}>Quay lại</Text></Pressable> : null}
    </View>
    <View style={styles.pad}>
      {KEYS.map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={k} onPress={() => press(k)}
        style={({ pressed }) => [styles.key, k === "OK" && styles.ok, pressed && styles.pressed]}>
        <Text style={[styles.keyText, k === "OK" && styles.okText, k === "xoá" && styles.small]}>{k}</Text>
      </Pressable>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: "row", gap: 18, alignItems: "center", justifyContent: "center" },
  left: { flex: 1, maxWidth: 340, gap: 6 },
  label: { ...playType.bodyBold, fontSize: 13, color: play.soft },
  q: { ...playType.title, fontSize: 24, color: play.ink },
  hint: { ...playType.body, fontSize: 12, color: play.soft },
  answer: { minHeight: 48, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: "#E2E7F2", justifyContent: "center", paddingHorizontal: 14 },
  answerText: { ...playType.title, fontSize: 26, color: play.ink },
  wrong: { ...playType.bodyBold, fontSize: 13, color: "#D8434E" },
  cancel: { alignSelf: "flex-start", paddingVertical: 6 },
  cancelText: { ...playType.bodyBold, fontSize: 14, color: play.blue },
  pad: { width: 216, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  key: { width: 68, height: 52, borderRadius: 16, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", borderBottomWidth: 3, borderBottomColor: "#DFE5EF" },
  keyText: { ...playType.title, fontSize: 22, color: play.ink },
  small: { fontSize: 15 },
  ok: { backgroundColor: play.leaf, borderBottomColor: "#1E8A5C" },
  okText: { color: "#FFFFFF" },
  pressed: { transform: [{ scale: 0.95 }] },
});
