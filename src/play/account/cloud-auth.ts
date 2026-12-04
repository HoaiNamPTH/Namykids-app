import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { secureAuthStorage } from "../../auth/secure-store";
import { normalizeEmail, PASSWORD_MIN, registerCloudBackend, setSignedInAccount, validEmail, type Account, type Provider } from "./account";

/**
 * Real parent sign-in against the NamyKids WEB Supabase project (the identity authority, see
 * docs/architecture/WEB_TOKEN_VERIFICATION_CONTRACT_v1.0.md), so one account works on the web and in the app.
 * Google opens in the system browser (PKCE). Apple uses the native sheet on iPhone/iPad and the browser elsewhere.
 * Supabase keeps the session in OS secure storage and refreshes it, so the parent signs in once per device.
 */

// Lets the web pop-up hand its result back to the page that opened it.
WebBrowser.maybeCompleteAuthSession();

// The NamyKids web Supabase project. Both values are PUBLIC by design (publishable key, safe in the app bundle;
// access is enforced by Supabase Auth and RLS). An .env can point a build elsewhere; written out in full so Expo inlines them.
const WEB_PROJECT_URL = "https://pglafhxddkepiodyhnzd.supabase.co";
const WEB_PUBLISHABLE_KEY = "sb_publishable_uAJ_UtWacAbBvUxlS1wsDA_4UNZYVAu";
const URL_ = process.env.EXPO_PUBLIC_WEB_SUPABASE_URL || WEB_PROJECT_URL;
const KEY = process.env.EXPO_PUBLIC_WEB_SUPABASE_PUBLISHABLE_KEY || WEB_PUBLISHABLE_KEY;

export type CloudError = "not-configured" | "cancelled" | "failed" | "email" | "password-short" | "exists" | "wrong-login" | "confirm-email";

let client: SupabaseClient | null = null;

export function cloudConfigured(): boolean {
  return !!(URL_ && KEY);
}

function supa(): SupabaseClient | null {
  if (!URL_ || !KEY) return null;
  client ??= createClient(URL_, KEY, {
    auth: {
      storage: Platform.OS === "web" ? undefined : secureAuthStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  });
  return client;
}

function providerOf(user: User): Provider {
  const p = user.app_metadata?.provider;
  return p === "google" || p === "apple" ? p : "email";
}

export function toAccount(user: User | null | undefined): Account | null {
  if (!user) return null;
  const created = Date.parse(user.created_at);
  return { email: user.email ?? "", provider: providerOf(user), trialStart: Number.isFinite(created) ? created : Date.now(), paid: false };
}

const c = supa();
if (c) {
  registerCloudBackend({
    async restore() {
      const { data } = await c.auth.getSession();
      return toAccount(data.session?.user);
    },
    async signOut() {
      await c.auth.signOut();
    },
  });
  c.auth.onAuthStateChange((_event, s) => setSignedInAccount(toAccount(s?.user)));
}

/** Google, or Apple outside iOS: the provider's page in the browser, then back into the app. */
async function browserSignIn(provider: "google" | "apple"): Promise<CloudError | null> {
  const sb = supa();
  if (!sb) return "not-configured";
  try {
    const redirectTo = Linking.createURL("auth-callback");
    const { data, error } = await sb.auth.signInWithOAuth({
      provider,
      options: { redirectTo, skipBrowserRedirect: true, queryParams: provider === "google" ? { prompt: "select_account" } : undefined },
    });
    if (error || !data.url) return "failed";
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success") return "cancelled";
    const code = new URL(result.url).searchParams.get("code");
    if (!code) return "failed";
    const exchanged = await sb.auth.exchangeCodeForSession(code);
    if (exchanged.error) return "failed";
    setSignedInAccount(toAccount(exchanged.data.user));
    return null;
  } catch {
    return "failed";
  }
}

export function signInWithGoogle(): Promise<CloudError | null> {
  return browserSignIn("google");
}

/** Apple asks only for the email. We never request the name. */
export async function signInWithApple(): Promise<CloudError | null> {
  const sb = supa();
  if (!sb) return "not-configured";
  if (Platform.OS !== "ios") return browserSignIn("apple");
  try {
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const cred = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL], nonce: hashedNonce });
    if (!cred.identityToken) return "failed";
    const { data, error } = await sb.auth.signInWithIdToken({ provider: "apple", token: cred.identityToken, nonce: rawNonce });
    if (error) return "failed";
    setSignedInAccount(toAccount(data.user));
    return null;
  } catch (e) {
    return (e as { code?: string })?.code === "ERR_REQUEST_CANCELED" ? "cancelled" : "failed";
  }
}

export async function emailSignUp(email: string, password: string): Promise<CloudError | null> {
  const sb = supa();
  if (!sb) return "not-configured";
  if (!validEmail(email)) return "email";
  if (password.length < PASSWORD_MIN) return "password-short";
  const { data, error } = await sb.auth.signUp({ email: normalizeEmail(email), password });
  if (error) return /registered|exists/i.test(error.message) ? "exists" : "failed";
  // Supabase returns a user with no identities when the email is already taken.
  if (data.user && data.user.identities?.length === 0) return "exists";
  if (!data.session) return "confirm-email";
  setSignedInAccount(toAccount(data.user));
  return null;
}

export async function emailSignIn(email: string, password: string): Promise<CloudError | null> {
  const sb = supa();
  if (!sb) return "not-configured";
  if (!validEmail(email)) return "email";
  const { data, error } = await sb.auth.signInWithPassword({ email: normalizeEmail(email), password });
  if (error) return /confirm/i.test(error.message) ? "confirm-email" : "wrong-login";
  setSignedInAccount(toAccount(data.user));
  return null;
}

/** iOS shows Apple's own button (required look); other platforms draw ours. */
export async function nativeAppleAvailable(): Promise<boolean> {
  if (Platform.OS !== "ios") return false;
  try { return await AppleAuthentication.isAvailableAsync(); } catch { return false; }
}
