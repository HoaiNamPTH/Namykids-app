import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { sha256 } from "./sha256";

/**
 * The parent's sign-in, remembered so the child goes straight to the games next time.
 *
 * Two back ends share this one store:
 * - CLOUD (Google, Apple or email through the NamyKids web Supabase account) when the app is built with
 *   EXPO_PUBLIC_WEB_SUPABASE_URL and EXPO_PUBLIC_WEB_SUPABASE_PUBLISHABLE_KEY. See ./cloud-auth.ts.
 * - PREVIEW (email only, kept on this device) when those keys are missing, so the app still runs.
 * Only the parent's email and sign-in method are kept. Nothing about the child is sent anywhere.
 */
export type Provider = "email" | "google" | "apple";
export type Account = { email: string; provider: Provider; trialStart: number; paid: boolean; salt?: string; hash?: string };
export type Session = { account: Account | null; signedIn: boolean; loaded: boolean };

/** What ./cloud-auth.ts plugs in. Kept as an interface so this file stays free of native modules. */
export type CloudBackend = {
  restore(): Promise<Account | null>;
  signOut(): Promise<void>;
};

const KEY = "namykids.account.v1";
let session: Session = { account: null, signedIn: false, loaded: false };
let cloud: CloudBackend | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<(s: Session) => void>();

function emit() {
  listeners.forEach((fn) => fn(session));
}

function set(next: Session) {
  session = next;
  emit();
  if (cloud) return; // the cloud session is stored by Supabase in secure storage, not here
  const { account, signedIn } = next;
  void AsyncStorage.setItem(KEY, JSON.stringify({ account, signedIn })).catch(() => undefined);
}

export function registerCloudBackend(backend: CloudBackend | null): void {
  cloud = backend;
}

export function isCloud(): boolean {
  return cloud !== null;
}

async function loadOnce() {
  try {
    if (cloud) {
      const account = await cloud.restore();
      session = { account, signedIn: !!account, loaded: true };
    } else {
      const raw = await AsyncStorage.getItem(KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<Session>) : {};
      const account: Account | null = saved.account ? { ...saved.account, provider: saved.account.provider ?? "email" } : null;
      session = { account, signedIn: !!saved.signedIn && !!account, loaded: true };
    }
  } catch {
    session = { ...session, loaded: true };
  }
  emit();
}

function load(): Promise<void> {
  if (session.loaded) return Promise.resolve();
  loading ??= loadOnce();
  return loading;
}

/** Cloud sign-in finished (or the token refreshed, or the parent signed out on another screen). */
export function setSignedInAccount(account: Account | null): void {
  set({ account, signedIn: !!account, loaded: true });
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase();
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(e));
export const PASSWORD_MIN = 6;
export const hashPassword = (salt: string, password: string) => sha256(`${salt}:${password}`);

export type AuthError = "email" | "password-short" | "exists" | "no-account" | "wrong-password";

/** PREVIEW email sign-up, on this device only. Cloud email sign-up lives in ./cloud-auth.ts. */
export function signUp(email: string, password: string, now = Date.now()): AuthError | null {
  if (!validEmail(email)) return "email";
  if (password.length < PASSWORD_MIN) return "password-short";
  if (session.account && session.account.email === normalizeEmail(email)) return "exists";
  const salt = Math.random().toString(36).slice(2) + now.toString(36);
  set({ account: { email: normalizeEmail(email), provider: "email", salt, hash: hashPassword(salt, password), trialStart: now, paid: false }, signedIn: true, loaded: true });
  return null;
}

/** PREVIEW email sign-in, on this device only. */
export function signIn(email: string, password: string): AuthError | null {
  const a = session.account;
  if (!validEmail(email)) return "email";
  if (!a || a.email !== normalizeEmail(email) || !a.salt) return "no-account";
  if (a.hash !== hashPassword(a.salt, password)) return "wrong-password";
  set({ ...session, signedIn: true });
  return null;
}

export async function signOut(): Promise<void> {
  if (cloud) {
    try { await cloud.signOut(); } catch { /* still forget the session on this device */ }
    set({ account: null, signedIn: false, loaded: true });
    return;
  }
  set({ ...session, signedIn: false });
}

/** Preview only: move the trial start so the PO can see the LIMITED state, and back. */
export function previewTrialEnded(ended: boolean, now = Date.now()): void {
  if (!session.account) return;
  set({ ...session, account: { ...session.account, trialStart: ended ? now - 8 * 24 * 60 * 60 * 1000 : now } });
}

export function useSession(): Session {
  const [s, setS] = useState(session);
  useEffect(() => {
    listeners.add(setS);
    setS(session);
    void load();
    return () => { listeners.delete(setS); };
  }, []);
  return s;
}
