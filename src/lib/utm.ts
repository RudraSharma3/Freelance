import type { UtmParams } from "@/types/analytics";

const STORAGE_KEY = "bb_utm_attribution";
const VISITOR_KEY = "bb_visitor_id";
const SESSION_KEY = "bb_session_id";

/**
 * Storage can be unavailable (private browsing, blocked site data) and then
 * throws. Analytics must never break the page, so every access is guarded and
 * falls back to an in-memory value for the rest of the visit.
 */
const memory = new Map<string, string>();

function read(store: "local" | "session", key: string): string | null {
  try {
    const s = store === "local" ? window.localStorage : window.sessionStorage;
    return s.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(store: "local" | "session", key: string, value: string) {
  memory.set(key, value);
  try {
    (store === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // storage blocked: the in-memory copy is enough for this visit
  }
}

const UTM_KEYS: (keyof UtmParams)[] = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
];

/** Captures UTM params from the URL on first touch and persists them across the visit (localStorage = first-touch attribution). */
export function captureUtm(): UtmParams | undefined {
  if (typeof window === "undefined") return undefined;

  const params = new URLSearchParams(window.location.search);
  const fromUrl: UtmParams = {};
  let found = false;
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value) {
      fromUrl[key] = value;
      found = true;
    }
  }

  const existing = read("local", STORAGE_KEY);

  if (found) {
    write("local", STORAGE_KEY, JSON.stringify(fromUrl));
    return fromUrl;
  }

  if (existing) {
    try {
      return JSON.parse(existing) as UtmParams;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

function randomId(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2);
}

/** Stable per-browser id, persisted in localStorage (no PII, no fingerprinting). */
export function getVisitorId(): string {
  if (typeof window === "undefined") return "server";
  let id = read("local", VISITOR_KEY);
  if (!id) {
    id = randomId();
    write("local", VISITOR_KEY, id);
  }
  return id;
}

/** Per-tab-session id, persisted in sessionStorage. */
export function getSessionId(): string {
  if (typeof window === "undefined") return "server";
  let id = read("session", SESSION_KEY);
  if (!id) {
    id = randomId();
    write("session", SESSION_KEY, id);
  }
  return id;
}
