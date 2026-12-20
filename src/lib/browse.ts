import { getExams, type RawQuestion } from "@/lib/quiz";

export type BrowseItem = {
  key: string;
  examId: string;
  examLabel: string;
  num: number;
  text: string;
  correct: string;
  answers: string[];
  topics: string[];
  qType: string;
};

const TOPIC_RULES: { topic: string; patterns: RegExp[] }[] = [
  { topic: "קורונה", patterns: [/קורונה|קוביד|COVID|מגפ/i] },
  { topic: "זקנה ואוכלוסייה בוגרת", patterns: [/זקנ|קשיש|מבוגר|בוגרת|גיל השלישי/] },
  { topic: "חוסן קהילתי", patterns: [/חוסן/] },
  { topic: "קהילה", patterns: [/קהיל/] },
  { topic: "אסונות ורעידות אדמה", patterns: [/רעידת אדמה|אסון|שיטפון|צונאמי|התפרצות/] },
  { topic: "תחלואה כרונית", patterns: [/תחלוא|מחלה כרונית|כרוני/] },
  { topic: "בריאות הנפש", patterns: [/נפש|דיכאון|חרדה|טראומה|PTSD/] },
  { topic: "מחקר ושיטות", patterns: [/מחקר|מדגם|ממצא|שאלון|ראיון|כמותי|איכותני/] },
  { topic: "התחדשות עירונית", patterns: [/התחדשות עירונית|פינוי בינוי|תמ"א/] },
  { topic: "מדיניות ובריאות הציבור", patterns: [/מדיניות|משרד הבריאות|בריאות הציבור|חקיקה|רגולצי/] },
  { topic: "מוגבלות", patterns: [/מוגבלות|נכות/] },
  { topic: "מיעוטים וחברה ערבית", patterns: [/ערבי|חרדי|מיעוט|בדואי|דרוזי/] },
  { topic: "מניעה וקידום בריאות", patterns: [/מניעה|קידום בריאות|חיסון|סקר/] },
];

function detectTopics(text: string): string[] {
  const hits = TOPIC_RULES.filter((r) => r.patterns.some((p) => p.test(text))).map((r) => r.topic);
  return hits.length ? hits : ["כללי"];
}

function detectType(text: string): string {
  if (/^מה\s+הוא|^מהי|^מהו|^מה\s+ההגדרה|הגדרה של|משמעות/.test(text)) return "הגדרה";
  if (/מחקר|ממצא|מדגם|נמצא ש|במחקר/.test(text)) return "ממצאי מחקר";
  if (/דוגמה|תרחיש|מקרה|סיפור|מצב שבו/.test(text)) return "תרחיש/מקרה";
  if (/^מה\s+מ|נכון|לא נכון|איזה מהבאים|מהבאים/.test(text)) return "רב-ברירה";
  if (/^מדוע|למה|מהי הסיבה|סיבה/.test(text)) return "סיבה/הסבר";
  return "כללי";
}

const cache = new Map<string, BrowseItem[]>();

export function getAllItems(courseId: string): BrowseItem[] {
  const c = cache.get(courseId);
  if (c) return c;
  const items: BrowseItem[] = [];
  for (const e of getExams(courseId)) {
    for (const q of e.questions as RawQuestion[]) {
      items.push({
        key: `${e.id}-${q.num}`,
        examId: e.id,
        examLabel: e.label,
        num: q.num,
        text: q.text,
        correct: q.answers[0],
        answers: q.answers,
        topics: q.topic ? [q.topic] : detectTopics(q.text + " " + q.answers.join(" ")),
        qType: detectType(q.text),
      });
    }
  }
  cache.set(courseId, items);
  return items;
}

export function getAllTopics(courseId: string): string[] {
  const set = new Set<string>();
  for (const it of getAllItems(courseId)) it.topics.forEach((t) => set.add(t));
  return Array.from(set).sort();
}

export function getAllTypes(courseId: string): string[] {
  const set = new Set<string>();
  for (const it of getAllItems(courseId)) set.add(it.qType);
  return Array.from(set).sort();
}
