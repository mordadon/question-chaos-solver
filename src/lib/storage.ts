// Local storage helpers — safe on SSR.
import type { QuizQuestion } from "@/lib/quiz";

const K = {
  marked: "pk:marked",
  wrong: "pk:wrong",
  history: "pk:history",
  progressPrefix: "pk:progress:",
  theme: "pk:theme",
  fontScale: "pk:fontScale",
};

const isBrowser = () => typeof window !== "undefined";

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

// ---- Marked (starred) ----
export function getMarked(): string[] {
  return readJSON<string[]>(K.marked, []);
}
export function isMarked(key: string): boolean {
  return getMarked().includes(key);
}
export function toggleMarked(key: string): boolean {
  const cur = new Set(getMarked());
  if (cur.has(key)) cur.delete(key);
  else cur.add(key);
  writeJSON(K.marked, Array.from(cur));
  return cur.has(key);
}

// ---- Wrong history ----
export function getWrong(): string[] {
  return readJSON<string[]>(K.wrong, []);
}
export function addWrong(keys: string[]) {
  const s = new Set(getWrong());
  keys.forEach((k) => s.add(k));
  writeJSON(K.wrong, Array.from(s));
}
export function removeWrong(keys: string[]) {
  const s = new Set(getWrong());
  keys.forEach((k) => s.delete(k));
  writeJSON(K.wrong, Array.from(s));
}
export function clearWrong() {
  writeJSON(K.wrong, []);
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
export function getHistory(): HistoryEntry[] {
  return readJSON<HistoryEntry[]>(K.history, []);
}
export function addHistory(e: HistoryEntry) {
  const list = getHistory();
  list.unshift(e);
  writeJSON(K.history, list.slice(0, 50));
}
export function clearHistory() {
  writeJSON(K.history, []);
}

// ---- In-progress quiz (per mode) ----
export type Progress = {
  title: string;
  feedback: "immediate" | "final";
  questions: QuizQuestion[];
  answers: (number | null)[];
  idx: number;
  savedAt: number;
};
export function saveProgress(mode: string, p: Progress) {
  writeJSON(K.progressPrefix + mode, p);
}
export function loadProgress(mode: string): Progress | null {
  return readJSON<Progress | null>(K.progressPrefix + mode, null);
}
export function clearProgress(mode: string) {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(K.progressPrefix + mode);
  } catch {
    /* ignore */
  }
}
export function listInProgress(): { mode: string; p: Progress }[] {
  if (!isBrowser()) return [];
  const out: { mode: string; p: Progress }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith(K.progressPrefix)) continue;
    const p = readJSON<Progress | null>(k, null);
    if (p) out.push({ mode: k.slice(K.progressPrefix.length), p });
  }
  return out.sort((a, b) => b.p.savedAt - a.p.savedAt);
}

// ---- Theme ----
export type Theme = "light" | "dark";
export function getTheme(): Theme {
  return (readJSON<Theme>(K.theme, "light") as Theme) || "light";
}
export function setTheme(t: Theme) {
  writeJSON(K.theme, t);
  applyTheme(t);
}
export function applyTheme(t: Theme) {
  if (!isBrowser()) return;
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

// ---- Font scale ----
export function getFontScale(): number {
  const v = readJSON<number>(K.fontScale, 1);
  return typeof v === "number" && v >= 0.85 && v <= 1.5 ? v : 1;
}
export function setFontScale(v: number) {
  writeJSON(K.fontScale, v);
  applyFontScale(v);
}
export function applyFontScale(v: number) {
  if (!isBrowser()) return;
  document.documentElement.style.setProperty("--font-scale", String(v));
}
