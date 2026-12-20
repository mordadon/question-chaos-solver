// Local storage helpers — per-course scoped, safe on SSR.
import type { QuizQuestion } from "@/lib/quiz";

const isBrowser = () => typeof window !== "undefined";

function ns(courseId: string, name: string) {
  return `pk:${courseId}:${name}`;
}

function readJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, val: unknown) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* ignore */
  }
}

// ---- One-time migration: legacy single-course keys -> public-health course ----
const MIGRATION_KEY = "pk:migrated:v2";
export function migrateLegacyStorage(defaultCourseId = "public-health") {
  if (!isBrowser()) return;
  try {
    if (localStorage.getItem(MIGRATION_KEY)) return;
    const moves: Array<[string, string]> = [
      ["pk:marked", ns(defaultCourseId, "marked")],
      ["pk:wrong", ns(defaultCourseId, "wrong")],
      ["pk:history", ns(defaultCourseId, "history")],
    ];
    for (const [from, to] of moves) {
      const v = localStorage.getItem(from);
      if (v && !localStorage.getItem(to)) localStorage.setItem(to, v);
      if (v) localStorage.removeItem(from);
    }
    // Progress keys: pk:progress:<mode> -> pk:<course>:progress:<mode>
    const legacyProgress: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("pk:progress:")) legacyProgress.push(k);
    }
    for (const k of legacyProgress) {
      const mode = k.slice("pk:progress:".length);
      const v = localStorage.getItem(k);
      const to = ns(defaultCourseId, `progress:${mode}`);
      if (v && !localStorage.getItem(to)) localStorage.setItem(to, v);
      localStorage.removeItem(k);
    }
    localStorage.setItem(MIGRATION_KEY, "1");
  } catch {
    /* ignore */
  }
}

// ---- Marked (starred) ----
export function getMarked(courseId: string): string[] {
  return readJSON<string[]>(ns(courseId, "marked"), []);
}
export function isMarked(courseId: string, key: string): boolean {
  return getMarked(courseId).includes(key);
}
export function toggleMarked(courseId: string, key: string): boolean {
  const cur = new Set(getMarked(courseId));
  if (cur.has(key)) cur.delete(key);
  else cur.add(key);
  writeJSON(ns(courseId, "marked"), Array.from(cur));
  return cur.has(key);
}

// ---- Wrong history ----
export function getWrong(courseId: string): string[] {
  return readJSON<string[]>(ns(courseId, "wrong"), []);
}
export function addWrong(courseId: string, keys: string[]) {
  const s = new Set(getWrong(courseId));
  keys.forEach((k) => s.add(k));
  writeJSON(ns(courseId, "wrong"), Array.from(s));
}
export function removeWrong(courseId: string, keys: string[]) {
  const s = new Set(getWrong(courseId));
  keys.forEach((k) => s.delete(k));
  writeJSON(ns(courseId, "wrong"), Array.from(s));
}
export function clearWrong(courseId: string) {
  writeJSON(ns(courseId, "wrong"), []);
}

// ---- Per-question stats: key -> [times correct, times answered] ----
export type Stats = Record<string, [number, number]>;
export function getStats(courseId: string): Stats {
  return readJSON<Stats>(ns(courseId, "stats"), {});
}
export function recordStats(courseId: string, results: { key: string; correct: boolean }[]) {
  if (!results.length) return;
  markPracticeDay();
  const s = getStats(courseId);
  for (const r of results) {
    const cur = s[r.key] ?? [0, 0];
    s[r.key] = [cur[0] + (r.correct ? 1 : 0), cur[1] + 1];
  }
  writeJSON(ns(courseId, "stats"), s);
}

// ---- Practice days (global): local dates on which at least one question was answered ----
const DAYS_KEY = "pk:days";
export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dd}`;
}
export function getPracticeDays(): string[] {
  return readJSON<string[]>(DAYS_KEY, []);
}
export function markPracticeDay(now: Date = new Date()) {
  const days = getPracticeDays();
  const k = dayKey(now);
  if (days.includes(k)) return;
  days.push(k);
  writeJSON(DAYS_KEY, days.slice(-400));
}
/** Consecutive practice days ending today, or yesterday when today has no practice yet. */
export function calcStreak(days: string[], today: Date = new Date()): number {
  const set = new Set(days);
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// ---- History (exam results) ----
export type HistoryEntry = {
  date: number;
  mode: string;
  title: string;
  total: number;
  correct: number;
  pct: number;
};
export function getHistory(courseId: string): HistoryEntry[] {
  return readJSON<HistoryEntry[]>(ns(courseId, "history"), []);
}
export function addHistory(courseId: string, e: HistoryEntry) {
  const list = getHistory(courseId);
  list.unshift(e);
  writeJSON(ns(courseId, "history"), list.slice(0, 50));
}
export function clearHistory(courseId: string) {
  writeJSON(ns(courseId, "history"), []);
}

// ---- In-progress quiz (per mode, per course) ----
export type Progress = {
  title: string;
  feedback: "immediate" | "final";
  questions: QuizQuestion[];
  answers: (number | null)[];
  idx: number;
  savedAt: number;
  startedAt?: number; // when the attempt began (used by the simulation timer)
};
export function saveProgress(courseId: string, mode: string, p: Progress) {
  writeJSON(ns(courseId, `progress:${mode}`), p);
}
export function loadProgress(courseId: string, mode: string): Progress | null {
  return readJSON<Progress | null>(ns(courseId, `progress:${mode}`), null);
}
export function clearProgress(courseId: string, mode: string) {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(ns(courseId, `progress:${mode}`));
  } catch {
    /* ignore */
  }
}
export function listInProgress(courseId: string): { mode: string; p: Progress }[] {
  if (!isBrowser()) return [];
  const prefix = ns(courseId, "progress:");
  const out: { mode: string; p: Progress }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(prefix)) continue;
    const p = readJSON<Progress | null>(k, null);
    if (p) out.push({ mode: k.slice(prefix.length), p });
  }
  return out.sort((a, b) => b.p.savedAt - a.p.savedAt);
}

// ---- Last results (per course+mode, persisted so refresh keeps results page) ----
export type LastResult = {
  title: string;
  feedback: "immediate" | "final";
  questions: QuizQuestion[];
  answers: (number | null)[];
  savedAt: number;
};
export function saveLastResult(courseId: string, mode: string, r: LastResult) {
  writeJSON(ns(courseId, `result:${mode}`), r);
}
export function loadLastResult(courseId: string, mode: string): LastResult | null {
  return readJSON<LastResult | null>(ns(courseId, `result:${mode}`), null);
}

// ---- Theme (global) ----
export type Theme = "light" | "dark";
export function getTheme(): Theme {
  return (readJSON<Theme>("pk:theme", "light") as Theme) || "light";
}
export function setTheme(t: Theme) {
  writeJSON("pk:theme", t);
  applyTheme(t);
}
export function applyTheme(t: Theme) {
  if (!isBrowser()) return;
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

// ---- Font scale (global) ----
export function getFontScale(): number {
  const v = readJSON<number>("pk:fontScale", 1);
  return typeof v === "number" && v >= 0.85 && v <= 1.5 ? v : 1;
}
export function setFontScale(v: number) {
  writeJSON("pk:fontScale", v);
  applyFontScale(v);
}
export function applyFontScale(v: number) {
  if (!isBrowser()) return;
  document.documentElement.style.setProperty("--font-scale", String(v));
}
