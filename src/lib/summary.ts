// Personal progress figures derived from what is saved on the device.
import { getExams } from "@/lib/quiz";
import type { Stats } from "@/lib/storage";

export type CourseProgress = {
  total: number; // questions in the course
  solved: number; // questions answered at least once
  mastered: number; // questions answered correctly at least once
  correct: number; // correct answers, all attempts
  attempts: number; // answers given, all attempts
};

export function courseProgress(courseId: string, stats: Stats): CourseProgress {
  const out: CourseProgress = { total: 0, solved: 0, mastered: 0, correct: 0, attempts: 0 };
  for (const e of getExams(courseId)) {
    for (const q of e.questions) {
      out.total++;
      const s = stats[`${e.id}-${q.num}`];
      if (!s) continue;
      if (s[1] > 0) out.solved++;
      if (s[0] > 0) out.mastered++;
      out.correct += s[0];
      out.attempts += s[1];
    }
  }
  return out;
}

export function pctOf(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}
