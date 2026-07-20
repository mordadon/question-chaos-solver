import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Download, HelpCircle, CalendarDays } from "lucide-react";
import checkedExam from "@/data/checked-exams/public-health-bnei-brak-2026-07-20.json";
import { getCourse } from "@/data/courses";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/c/$courseId/exam-check")({
  head: () => ({
    meta: [
      { title: "בדיקת מבחנים – בריאות הציבור" },
      {
        name: "description",
        content: "בדיקת מבחן בריאות הציבור מתאריך 20/07/2026 עם סימון תשובות נכונות לפי המאגר הקיים.",
      },
      { property: "og:title", content: "בדיקת מבחנים – בריאות הציבור" },
      {
        property: "og:description",
        content: "מבחן מסומן מתאריך 20/07/2026 לפי מאגר השאלות הקיים באתר.",
      },
    ],
  }),
  component: ExamCheckPage,
});

type CheckedRow = (typeof checkedExam.rows)[number];

function ExamCheckPage() {
  const { courseId } = Route.useParams();
  const course = getCourse(courseId);

  if (!course || checkedExam.courseId !== courseId) {
    return (
      <div className="p-8 text-center" dir="rtl">
        מבחן בדיקה לא נמצא לקורס הזה. <Link to="/" className="text-blue-600 underline">חזרה</Link>
      </div>
    );
  }

  const foundCount = checkedExam.rows.filter((row) => row.m.found).length;
  const missingCount = checkedExam.rows.length - foundCount;

  return (
    <div className="min-h-screen" dir="rtl">
      <TopBar title="בדיקת מבחנים" showCourseSwitch />
      <main className="mx-auto max-w-4xl px-3 py-5 sm:py-8">
        <Link
          to="/c/$courseId"
          params={{ courseId }}
          className="inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-blue-600 mb-4"
        >
          <ArrowRight className="h-4 w-4" /> חזרה לקורס
        </Link>

        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 shadow-sm mb-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-200 bg-violet-100 dark:bg-violet-950/40 rounded-full px-3 py-1 mb-3">
                <CalendarDays className="h-4 w-4" /> {checkedExam.date}
              </div>
              <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-50 leading-tight">
                {checkedExam.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                זה המבחן שהעלית — שמור כאן כבדיקה מוכנה בלי העלאת PDF.
              </p>
            </div>
            <button
              onClick={() => exportRowsToCsv(checkedExam.rows, checkedExam.title)}
              className="inline-flex items-center justify-center gap-1.5 text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-3 py-2"
            >
              <Download className="h-4 w-4" /> ייצוא לאקסל / Google Sheets
            </button>
          </div>
        </section>

        <section className="grid grid-cols-3 gap-2 mb-4">
          <SummaryCard label="שאלות" value={checkedExam.rows.length} />
          <SummaryCard label="סומנו" value={foundCount} tone="green" />
          <SummaryCard label="לא זוהו" value={missingCount} tone="amber" />
        </section>

        {missingCount > 0 && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-xl p-4 text-sm text-amber-900 dark:text-amber-100 mb-4">
            שאלות שלא זוהו במאגר מוצגות בלי סימון ירוק, כדי לא לנחש תשובה לא בטוחה.
          </div>
        )}

        <section className="space-y-3">
          {checkedExam.rows.map((row) => (
            <QuestionCard key={row.q.num} row={row} />
          ))}
        </section>
      </main>
    </div>
  );
}

function SummaryCard({ label, value, tone = "slate" }: { label: string; value: number; tone?: "slate" | "green" | "amber" }) {
  const toneClass =
    tone === "green"
      ? "border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
      : tone === "amber"
        ? "border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
        : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200";

  return (
    <div className={`bg-white dark:bg-slate-800 border ${toneClass} rounded-xl p-3 text-center shadow-sm`}>
      <div className="text-xl sm:text-2xl font-extrabold">{value}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

function QuestionCard({ row }: { row: CheckedRow }) {
  const letters = ["א", "ב", "ג", "ד"];

  return (
    <article id={`q-${row.q.num}`} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm scroll-mt-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h2 className="text-slate-900 dark:text-slate-100 font-semibold text-sm sm:text-base leading-relaxed">
          <span className="text-slate-400 mr-1">{row.q.num}.</span> {row.q.text}
        </h2>
        {row.m.found ? (
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/50 rounded-full px-2 py-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> סומן
          </span>
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-700 rounded-full px-2 py-1">
            <HelpCircle className="h-3.5 w-3.5" /> לא זוהה
          </span>
        )}
      </div>

      <ul className="space-y-1.5">
        {row.q.answers.map((answer, index) => {
          const isCorrect = row.m.found && row.m.correctIndex === index;
          return (
            <li
              key={`${row.q.num}-${index}`}
              className={`flex items-start gap-2 p-2 rounded-lg text-sm ${
                isCorrect
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800"
                  : "border border-transparent"
              }`}
            >
              <span
                className={`shrink-0 h-6 w-6 rounded-full grid place-items-center text-xs font-bold ${
                  isCorrect
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {letters[index]}
              </span>
              <span className="text-slate-800 dark:text-slate-100 leading-relaxed pt-0.5">{answer}</span>
            </li>
          );
        })}
      </ul>

      {row.m.found && row.m.bankExamLabel && (
        <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          מקור במאגר: {row.m.bankExamLabel}
        </div>
      )}
    </article>
  );
}

function csvEscape(value: string): string {
  const safe = (value ?? "").replace(/\r?\n/g, " ").trim();
  return `"${safe.replace(/"/g, '""')}"`;
}

function exportRowsToCsv(rows: typeof checkedExam.rows, title: string) {
  const letters = ["א", "ב", "ג", "ד"];
  const headers = [
    "מספר",
    "שאלה",
    "תשובה א",
    "תשובה ב",
    "תשובה ג",
    "תשובה ד",
    "תשובה נכונה (אות)",
    "תשובה נכונה (טקסט)",
    "סטטוס",
    "מקור במאגר",
  ];
  const lines = [headers.map(csvEscape).join(",")];

  for (const row of rows) {
    const letter = row.m.found && row.m.correctIndex != null ? letters[row.m.correctIndex] : "";
    const correctText = row.m.found && row.m.correctIndex != null ? row.q.answers[row.m.correctIndex] ?? "" : "";
    lines.push(
      [
        String(row.q.num),
        row.q.text,
        row.q.answers[0] ?? "",
        row.q.answers[1] ?? "",
        row.q.answers[2] ?? "",
        row.q.answers[3] ?? "",
        letter,
        correctText,
        row.m.found ? "נמצא במאגר" : "לא נמצא",
        row.m.bankExamLabel ?? "",
      ]
        .map(csvEscape)
        .join(","),
    );
  }

  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title}-${checkedExam.date.replaceAll("/", "-")}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}