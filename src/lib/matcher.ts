// Fuzzy matching of uploaded exam questions to the existing course bank.
import { getAllItems, type BrowseItem } from "@/lib/browse";

export function normalize(s: string): string {
  return s
    .replace(/[\u0591-\u05C7]/g, "") // niqqud
    .replace(/["'׳״`]/g, "")
    .replace(/[.,;:!?()[\]{}\-–—/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function tokens(s: string): Set<string> {
  return new Set(
    normalize(s)
      .split(" ")
      .filter((w) => w.length >= 3),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

export type MatchResult = {
  found: boolean;
  correctIndex?: number; // 0..3 into uploaded question's answers
  correctText?: string;
  score?: number;
  bankExamLabel?: string;
};

export function matchQuestion(
  courseId: string,
  qText: string,
  qAnswers: string[],
): MatchResult {
  const items = getAllItems(courseId);
  const qTok = tokens(qText);
  let best: { item: BrowseItem; score: number; shared: number } | null = null;
  for (const it of items) {
    const itTok = tokens(it.text);
    const score = jaccard(qTok, itTok);
    if (!best || score > best.score) {
      let shared = 0;
      for (const t of qTok) if (itTok.has(t)) shared++;
      best = { item: it, score, shared };
    }
  }
  if (!best || best.score < 0.72 || best.shared < 4) return { found: false };

  // Now find which uploaded answer matches best.correct
  const correctTok = tokens(best.item.correct);
  let bestIdx = -1;
  let bestAns = 0;
  qAnswers.forEach((a, i) => {
    const s = jaccard(tokens(a), correctTok);
    if (s > bestAns) {
      bestAns = s;
      bestIdx = i;
    }
  });
  if (bestIdx < 0 || bestAns < 0.5) return { found: false };
  return {
    found: true,
    correctIndex: bestIdx,
    correctText: best.item.correct,
    score: best.score,
    bankExamLabel: best.item.examLabel,
  };
}
