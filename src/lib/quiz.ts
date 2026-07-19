import questionsData from "@/data/questions.json";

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
  // shuffled display
  options: { text: string; isCorrect: boolean }[];
};

const data = questionsData as { exams: Exam[]; total: number };

export function getExams(): Exam[] {
  return data.exams;
}

export function getTotal(): number {
  return data.total;
}

export function findExam(id: string): Exam | undefined {
  return data.exams.find((e) => e.id === id);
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

export function buildQuiz(mode: string): {
  title: string;
  questions: QuizQuestion[];
} | null {
  if (mode === "all") {
    const all: QuizQuestion[] = [];
    for (const e of data.exams) {
      for (const q of e.questions) all.push(toQuiz(e.id, e.label, q));
    }
    return {
      title: `כל השאלות — מעורבב (${all.length})`,
      questions: shuffle(all),
    };
  }
  const exam = findExam(mode);
  if (!exam) return null;
  const qs = shuffle(exam.questions.map((q) => toQuiz(exam.id, exam.label, q)));
  return {
    title: exam.label,
    questions: qs,
  };
}
