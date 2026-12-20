import { describe, expect, it } from "vitest";
import { COURSES } from "@/data/courses";
import { buildQuiz, getExams, getRepeatedCount, simScore, SIM_MINUTES, SIM_QUESTIONS, type QuizQuestion } from "@/lib/quiz";

// Two questions are the same one when both the text and the correct answer match.
const sig = (q: QuizQuestion) => `${q.text}|${q.options.find((o) => o.isCorrect)!.text}`;

describe("answer shuffling", () => {
  it.each(COURSES.map((c) => c.id))("%s: only the original first answer is marked correct", (id) => {
    const quiz = buildQuiz(id, "all")!;
    const firstAnswer = new Map<string, string>();
    for (const e of getExams(id)) for (const q of e.questions) firstAnswer.set(`${e.id}-${q.num}`, q.answers[0]!);
    let correctNotFirst = 0;
    for (const q of quiz.questions) {
      const right = q.options.filter((o) => o.isCorrect);
      expect(right).toHaveLength(1);
      expect(right[0]!.text).toBe(firstAnswer.get(q.key));
      if (!q.options[0]!.isCorrect) correctNotFirst++;
    }
    // Shuffled: the correct answer is not always shown first.
    expect(correctNotFirst).toBeGreaterThan(quiz.questions.length / 2);
  });
});

describe("clinical pharmacology course", () => {
  it("has 7 exams of 40 questions", () => {
    const exams = getExams("clinical-pharmacology");
    expect(exams.map((e) => e.questions.length)).toEqual([40, 40, 40, 40, 40, 40, 40]);
  });
  it("repeated-questions mode holds only questions seen in 2+ exams, once each", () => {
    const quiz = buildQuiz("clinical-pharmacology", "repeat")!;
    expect(quiz.questions).toHaveLength(getRepeatedCount("clinical-pharmacology"));
    expect(quiz.questions.every((q) => (q.seenIn ?? 1) >= 2)).toBe(true);
    expect(new Set(quiz.questions.map(sig)).size).toBe(quiz.questions.length);
  });
});

describe("exam simulation", () => {
  it("is 40 distinct questions in 90 minutes", () => {
    expect(SIM_QUESTIONS).toBe(40);
    expect(SIM_MINUTES).toBe(90);
    const quiz = buildQuiz("clinical-pharmacology", "sim")!;
    expect(quiz.questions).toHaveLength(40);
    expect(new Set(quiz.questions.map(sig)).size).toBe(40);
  });
  it("scores 2.5 points per question, out of 100", () => {
    expect(simScore(1, 40)).toBe(2.5);
    expect(simScore(31, 40)).toBe(77.5);
    expect(simScore(40, 40)).toBe(100);
  });
});

describe("practice streak", () => {
  const today = new Date(2026, 11, 21, 9, 0);
  it("counts consecutive days ending today", async () => {
    const { calcStreak } = await import("@/lib/storage");
    expect(calcStreak(["2026-12-19", "2026-12-20", "2026-12-21"], today)).toBe(3);
  });
  it("still counts when today has no practice yet, and stops at a gap", async () => {
    const { calcStreak } = await import("@/lib/storage");
    expect(calcStreak(["2026-12-17", "2026-12-19", "2026-12-20"], today)).toBe(2);
    expect(calcStreak(["2026-12-18"], today)).toBe(0);
    expect(calcStreak([], today)).toBe(0);
  });
});
