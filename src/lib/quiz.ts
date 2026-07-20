import { getCourse } from "@/data/courses";

export type RawQuestion = {
  num: number;
  text: string;
  answers: string[]; // [א, ב, ג, ד] — index 0 is always correct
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
  const exam = findExam(courseId, mode);
  if (!exam) return null;
  const qs = shuffle(exam.questions.map((q) => toQuiz(exam.id, exam.label, q)));
  return { title: exam.label, questions: qs };
}
