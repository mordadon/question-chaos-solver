import { getCourse } from "@/data/courses";

export type RawQuestion = {
  num: number;
  text: string;
  answers: string[]; // [א, ב, ג, ד] — index 0 is always correct
  topic?: string;
  seenIn?: number; // number of exams this question appeared in
};

export type Exam = {
  id: string;
  label: string;
  questions: RawQuestion[];
};

export type QuizQuestion = {
  key: string; // unique per session (examId-num)
  examId: string;
  examLabel: string;
  num: number;
  text: string;
  options: { text: string; isCorrect: boolean }[];
  topic?: string;
  seenIn?: number;
};

function data(courseId: string) {
  const c = getCourse(courseId);
  if (!c) throw new Error(`Unknown course: ${courseId}`);
  return c.data;
}

export function getExams(courseId: string): Exam[] {
  return data(courseId).exams;
}

export function getTotal(courseId: string): number {
  return data(courseId).total;
}

export function findExam(courseId: string, id: string): Exam | undefined {
  return data(courseId).exams.find((e) => e.id === id);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function toQuiz(examId: string, examLabel: string, q: RawQuestion): QuizQuestion {
  const options = shuffle(
    q.answers.map((text, idx) => ({ text, isCorrect: idx === 0 })),
  );
  return {
    key: `${examId}-${q.num}`,
    examId,
    examLabel,
    num: q.num,
    text: q.text,
    options,
    ...(q.topic ? { topic: q.topic } : {}),
    ...(q.seenIn ? { seenIn: q.seenIn } : {}),
  };
}

const byKeyCache = new Map<
  string,
  Map<string, { examId: string; examLabel: string; q: RawQuestion }>
>();
function byKey(courseId: string) {
  const cached = byKeyCache.get(courseId);
  if (cached) return cached;
  const m = new Map<string, { examId: string; examLabel: string; q: RawQuestion }>();
  for (const e of data(courseId).exams) {
    for (const q of e.questions) m.set(`${e.id}-${q.num}`, { examId: e.id, examLabel: e.label, q });
  }
  byKeyCache.set(courseId, m);
  return m;
}

// ---- Exam simulation rules ----
export const SIM_QUESTIONS = 40;
export const SIM_MINUTES = 90;
/** Score out of 100 — every question is worth the same (2.5 points with 40 questions). */
export function simScore(correct: number, total: number): number {
  if (!total) return 0;
  return Math.round(((correct * 100) / total) * 10) / 10;
}

type Entry = { key: string; examId: string; examLabel: string; q: RawQuestion };

// The same question can appear in several exams — keep the first occurrence only.
const uniqueCache = new Map<string, Entry[]>();
function uniqueEntries(courseId: string): Entry[] {
  const cached = uniqueCache.get(courseId);
  if (cached) return cached;
  const seen = new Set<string>();
  const out: Entry[] = [];
  for (const e of data(courseId).exams) {
    for (const q of e.questions) {
      const sig = `${q.text.replace(/\s+/g, " ").trim()}|${(q.answers[0] ?? "").trim()}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push({ key: `${e.id}-${q.num}`, examId: e.id, examLabel: e.label, q });
    }
  }
  uniqueCache.set(courseId, out);
  return out;
}

export type TopicInfo = {
  index: number;
  name: string;
  count: number; // distinct questions
  keys: string[]; // every question key of the topic, duplicates across exams included
};

const topicsCache = new Map<string, TopicInfo[]>();
/** Topics of a course, from the optional `topic` field. Empty when the course has none. */
export function getTopics(courseId: string): TopicInfo[] {
  const cached = topicsCache.get(courseId);
  if (cached) return cached;
  const map = new Map<string, TopicInfo>();
  for (const e of data(courseId).exams) {
    for (const q of e.questions) {
      if (!q.topic) continue;
      let t = map.get(q.topic);
      if (!t) {
        t = { index: map.size, name: q.topic, count: 0, keys: [] };
        map.set(q.topic, t);
      }
      t.keys.push(`${e.id}-${q.num}`);
    }
  }
  for (const u of uniqueEntries(courseId)) {
    const t = u.q.topic ? map.get(u.q.topic) : undefined;
    if (t) t.count++;
  }
  const out = Array.from(map.values());
  topicsCache.set(courseId, out);
  return out;
}

/** Number of distinct questions that appeared in two exams or more. */
export function getRepeatedCount(courseId: string): number {
  return uniqueEntries(courseId).filter((e) => (e.q.seenIn ?? 1) >= 2).length;
}

export function buildFromKeys(
  courseId: string,
  keys: string[],
  title: string,
): { title: string; questions: QuizQuestion[] } | null {
  const m = byKey(courseId);
  const qs: QuizQuestion[] = [];
  for (const k of keys) {
    const e = m.get(k);
    if (e) qs.push(toQuiz(e.examId, e.examLabel, e.q));
  }
  if (!qs.length) return null;
  return { title, questions: shuffle(qs) };
}

export function buildQuiz(
  courseId: string,
  mode: string,
): { title: string; questions: QuizQuestion[] } | null {
  const d = data(courseId);
  if (mode === "all") {
    const all: QuizQuestion[] = [];
    for (const e of d.exams) {
      for (const q of e.questions) all.push(toQuiz(e.id, e.label, q));
    }
    return { title: `כל השאלות — מעורבב (${all.length})`, questions: shuffle(all) };
  }
  if (mode === "sim") {
    const picked = shuffle(uniqueEntries(courseId)).slice(0, SIM_QUESTIONS);
    if (!picked.length) return null;
    return {
      title: "סימולציית מבחן",
      questions: picked.map((e) => toQuiz(e.examId, e.examLabel, e.q)),
    };
  }
  if (mode === "repeat") {
    const rep = uniqueEntries(courseId).filter((e) => (e.q.seenIn ?? 1) >= 2);
    if (!rep.length) return null;
    return {
      title: `שאלות שחוזרות במבחנים (${rep.length})`,
      questions: shuffle(rep.map((e) => toQuiz(e.examId, e.examLabel, e.q))),
    };
  }
  if (mode.startsWith("topic-")) {
    const t = getTopics(courseId)[Number(mode.slice(6))];
    if (!t) return null;
    const qs = uniqueEntries(courseId).filter((e) => e.q.topic === t.name);
    return {
      title: `נושא: ${t.name}`,
      questions: shuffle(qs.map((e) => toQuiz(e.examId, e.examLabel, e.q))),
    };
  }
  const exam = findExam(courseId, mode);
  if (!exam) return null;
  const qs = shuffle(exam.questions.map((q) => toQuiz(exam.id, exam.label, q)));
  return { title: exam.label, questions: qs };
}
