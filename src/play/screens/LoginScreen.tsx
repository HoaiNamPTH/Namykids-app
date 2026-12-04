import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { foundationAssets } from "../../ui/foundation-assets";
import { playType } from "../../ui/typography";
import { PASSWORD_MIN, signIn, signUp, useSession, type AuthError } from "../account/account";
import { TRIAL_DAYS } from "../account/access";
import { cloudConfigured, emailSignIn, emailSignUp, nativeAppleAvailable, signInWithApple, signInWithGoogle, type CloudError } from "../account/cloud-auth";
import { ParentGate } from "../account/ParentGate";
import { play } from "../theme";
import { PlayScreen, Sub, Title } from "../ui";

const ERRORS: Record<AuthError | CloudError, string | null> = {
  email: "Email chưa đúng. Bố mẹ xem lại giúp nhé.",
  "password-short": `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`,
  exists: "Email này đã có tài khoản. Bố mẹ chọn Đăng nhập nhé.",
  "no-account": "Chưa có tài khoản với email này. Bố mẹ chọn Tạo tài khoản nhé.",
  "wrong-password": "Mật khẩu chưa đúng.",
  "wrong-login": "Email hoặc mật khẩu chưa đúng.",
  "confirm-email": "Bố mẹ mở hộp thư, bấm vào link xác nhận, rồi quay lại đăng nhập nhé.",
  "not-configured": "Bản xem trước chưa nối tài khoản Google, Apple. Bố mẹ dùng email bên dưới để thử nhé.",
  failed: "Chưa đăng nhập được. Bố mẹ kiểm tra mạng rồi thử lại nhé.",
  cancelled: null,
};

type Pending = "google" | "apple" | null;

/**
 * First screen after install: the parent signs in (Google, Apple, or email). The session is remembered,
 * so from then on the app opens straight into the games. Google and Apple open a page outside the app,
 * so a parent gate comes first (Apple Kids Category).
 */
export function LoginScreen({ onDone }: { onDone: () => void }) {
  const { account } = useSession();
  const cloud = cloudConfigured();
  const [view, setView] = useState<"main" | "email">("main");
  const [mode, setMode] = useState<"up" | "in">(account ? "in" : "up");
  const [email, setEmail] = useState(account?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gateFor, setGateFor] = useState<Pending>(null);
  const [gatePassed, setGatePassed] = useState(false);
  const [appleNative, setAppleNative] = useState(false);
  useEffect(() => { void nativeAppleAvailable().then(setAppleNative); }, []);

  const finish = (result: AuthError | CloudError | null) => {
    setBusy(false);
    if (!result) { onDone(); return; }
    setError(ERRORS[result]);
  };

  const runProvider = async (p: "google" | "apple") => {
    setError(null); setBusy(true);
    finish(await (p === "google" ? signInWithGoogle() : signInWithApple()));
  };
  const tapProvider = (p: "google" | "apple") => {
    if (busy) return;
    if (gatePassed) { void runProvider(p); return; }
    setGateFor(p);
  };

  const submitEmail = async () => {
    if (busy) return;
    setError(null);
    if (!cloud) { finish(mode === "up" ? signUp(email, password) : signIn(email, password)); return; }
    setBusy(true);
    finish(await (mode === "up" ? emailSignUp(email, password) : emailSignIn(email, password)));
  };

  if (gateFor) {
    return <PlayScreen>
      <ParentGate hint={`Bố mẹ trả lời để mở trang đăng nhập ${gateFor === "google" ? "Google" : "Apple"}.`}
        onCancel={() => setGateFor(null)}
        onPass={() => { const p = gateFor; setGateFor(null); setGatePassed(true); void runProvider(p); }} />
    </PlayScreen>;
  }

  return <PlayScreen style={styles.row}>
    <View style={styles.left}>
      <Text style={styles.logo}>NamyKids</Text>
      <Image accessible={false} source={foundationAssets.namiGuide} resizeMode="contain" style={styles.nami} />
    </View>
    <View style={styles.card}>
      {view === "main" ? <>
        <Title size={24}>Chào bố mẹ!</Title>
        <Sub>{`Đăng nhập một lần, lần sau bé vào chơi ngay. Dùng thử đầy đủ ${TRIAL_DAYS} ngày.`}</Sub>
        <Pressable accessibilityRole="button" accessibilityLabel="Tiếp tục với Google" onPress={() => tapProvider("google")}
          style={({ pressed }) => [styles.google, pressed && styles.pressed]}>
          <GoogleG />
          <Text style={styles.googleText}>Tiếp tục với Google</Text>
        </Pressable>
        {appleNative
          ? <AppleAuthentication.AppleAuthenticationButton buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK} cornerRadius={23} style={styles.appleNative} onPress={() => tapProvider("apple")} />
          : <Pressable accessibilityRole="button" accessibilityLabel="Tiếp tục với Apple" onPress={() => tapProvider("apple")}
              style={({ pressed }) => [styles.apple, pressed && styles.pressed]}>
              <Text style={styles.appleText}>Tiếp tục với Apple</Text>
            </Pressable>}
        {busy ? <ActivityIndicator color={play.blue} /> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" onPress={() => { setView("email"); setError(null); }} style={styles.link}>
          <Text style={styles.linkText}>Hoặc dùng email</Text>
        </Pressable>
        <Text style={styles.note}>App chỉ lưu email của bố mẹ để nhớ đăng nhập. Không lưu thông tin nào của bé.</Text>
      </> : <>
        <Title size={22}>{mode === "up" ? "Tạo tài khoản bằng email" : "Đăng nhập bằng email"}</Title>
        <View style={styles.tabs}>
          {(["up", "in"] as const).map((m) => <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: mode === m }} onPress={() => { setMode(m); setError(null); }}
            style={[styles.tab, mode === m && styles.tabOn]}><Text style={[styles.tabText, mode === m && styles.tabTextOn]}>{m === "up" ? "Tạo tài khoản" : "Đăng nhập"}</Text></Pressable>)}
        </View>
        <TextInput accessibilityLabel="Email" placeholder="Email của bố mẹ" placeholderTextColor="#9AA3BF" value={email} onChangeText={setEmail}
          autoCapitalize="none" autoComplete="email" keyboardType="email-address" style={styles.input} />
        <TextInput accessibilityLabel="Mật khẩu" placeholder={`Mật khẩu (ít nhất ${PASSWORD_MIN} ký tự)`} placeholderTextColor="#9AA3BF" value={password} onChangeText={setPassword}
          secureTextEntry autoComplete={mode === "up" ? "new-password" : "current-password"} onSubmitEditing={() => void submitEmail()} style={styles.input} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" onPress={() => void submitEmail()} style={({ pressed }) => [styles.go, pressed && styles.pressed]}>
          {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.goText}>{mode === "up" ? "Bắt đầu dùng thử" : "Đăng nhập"}</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => { setView("main"); setError(null); }} style={styles.link}>
          <Text style={styles.linkText}>Quay lại Google, Apple</Text>
        </Pressable>
        {!cloud ? <Text style={styles.note}>Bản xem trước: tài khoản email chỉ lưu trên máy này.</Text> : null}
      </>}
    </View>
  </PlayScreen>;
}

/** Google's standard multicolour "G" mark (Google sign-in branding guidelines). */
function GoogleG() {
  return <Svg width={20} height={20} viewBox="0 0 18 18" accessible={false}>
    <Path fill="#EA4335" d="M9 3.48c1.69 0 2.83.73 3.48 1.34l2.54-2.48C13.46.89 11.43 0 9 0 5.48 0 2.44 2.02.96 4.96l2.91 2.26C4.6 5.05 6.62 3.48 9 3.48z" />
    <Path fill="#4285F4" d="M17.64 9.2c0-.74-.06-1.28-.19-1.84H9v3.34h4.96c-.1.83-.64 2.08-1.84 2.92l2.84 2.2c1.7-1.57 2.68-3.88 2.68-6.62z" />
    <Path fill="#FBBC05" d="M3.88 10.78A5.54 5.54 0 0 1 3.58 9c0-.62.11-1.22.29-1.78L.96 4.96A9.008 9.008 0 0 0 0 9c0 1.45.35 2.82.96 4.04l2.92-2.26z" />
    <Path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.84-2.2c-.76.53-1.78.9-3.12.9-2.38 0-4.4-1.57-5.12-3.74L.97 13.04C2.45 15.98 5.48 18 9 18z" />
  </Svg>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 16, alignItems: "center" },
  left: { width: "30%", height: "100%", justifyContent: "flex-end" },
  logo: { ...playType.title, fontSize: 32, color: "#6A3FD8" },
  nami: { flex: 1, width: "100%" },
  card: { flex: 1, maxWidth: 460, backgroundColor: play.panel, borderRadius: 26, padding: 16, gap: 8 },
  google: { minHeight: 46, borderRadius: 23, backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: "#DADCE0", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  googleText: { ...playType.bodyBold, fontSize: 16, color: "#1F1F1F" },
  apple: { minHeight: 46, borderRadius: 23, backgroundColor: "#000000", alignItems: "center", justifyContent: "center" },
  appleText: { ...playType.bodyBold, fontSize: 16, color: "#FFFFFF" },
  appleNative: { height: 46, width: "100%" },
  link: { alignSelf: "center", paddingVertical: 4 },
  linkText: { ...playType.bodyBold, fontSize: 14, color: play.blue, textDecorationLine: "underline" },
  tabs: { flexDirection: "row", gap: 6 },
  tab: { flex: 1, minHeight: 38, borderRadius: 19, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  tabOn: { backgroundColor: play.blue },
  tabText: { ...playType.bodyBold, fontSize: 14, color: play.ink },
  tabTextOn: { color: "#FFFFFF" },
  input: { ...playType.body, fontSize: 15, color: play.ink, backgroundColor: "#FFFFFF", borderRadius: 14, paddingHorizontal: 12, minHeight: 42, borderWidth: 2, borderColor: "#E2E7F2" },
  error: { ...playType.bodyBold, fontSize: 13, color: "#D8434E" },
  go: { minHeight: 46, borderRadius: 23, backgroundColor: play.leaf, alignItems: "center", justifyContent: "center", borderBottomWidth: 4, borderBottomColor: "#1E8A5C" },
  goText: { ...playType.title, fontSize: 18, color: "#FFFFFF" },
  note: { ...playType.body, fontSize: 11, color: play.soft, textAlign: "center" },
  pressed: { transform: [{ scale: 0.97 }] },
});
