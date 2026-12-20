import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Upload, CheckCircle2, HelpCircle, ArrowRight, Download } from "lucide-react";
import { getCourse } from "@/data/courses";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/c/$courseId/upload")({
  component: UploadPage,
});

type ParsedQuestion = {
  num: number;
  text: string;
  answers: string[];
};

type MatchResult = {
  found: boolean;
  correctIndex?: number;
  correctText?: string;
  score?: number;
  bankExamLabel?: string;
};

type Row = { q: ParsedQuestion; m: MatchResult };

function UploadPage() {
  const { courseId } = Route.useParams();
  const course = getCourse(courseId);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [usedOcr, setUsedOcr] = useState(false);
  const [strongOcr, setStrongOcr] = useState(false);
  const [rawSample, setRawSample] = useState<string>("");
  const [lastFile, setLastFile] = useState<File | null>(null);

  if (!course) {
    return (
      <div className="p-8 text-center" dir="rtl">
        קורס לא נמצא. <Link to="/" className="text-blue-600 underline">חזרה</Link>
      </div>
    );
  }

  async function onFile(f: File | null, opts?: { forceStrongOcr?: boolean }) {
    if (!f) return;
    setBusy(true);
    setRows(null);
    setLastFile(f);
    setStatus(opts?.forceStrongOcr ? "מריץ OCR חזק..." : "מפרסר את הקובץ...");
    try {
      const [{ parseExamPdf }, { matchQuestion }] = await Promise.all([
        import("@/lib/pdf-parse"),
        import("@/lib/matcher"),
      ]);
      const { questions, usedOcr, strongOcr, rawSample } = await parseExamPdf(
        f,
        (m) => setStatus(m),
        { forceStrongOcr: opts?.forceStrongOcr },
      );
      setUsedOcr(usedOcr);
      setStrongOcr(!!strongOcr);
      setRawSample(rawSample || "");
      setStatus(`מחפש התאמות במאגר (${questions.length} שאלות)...`);
      const rs: Row[] = questions.map((q) => ({
        q,
        m: matchQuestion(courseId, q.text, q.answers),

      }));
      setRows(rs);
      setStatus("");
    } catch (e: any) {
      setStatus("שגיאה בקריאת הקובץ: " + (e?.message || String(e)));
    } finally {
      setBusy(false);
    }
  }

  const foundCount = rows?.filter((r) => r.m.found).length ?? 0;

  return (
    <div className="app-page" data-course={courseId} dir="rtl">
      <TopBar title="העלאת מבחן חדש" showCourseSwitch />
      <div className="mx-auto max-w-4xl px-3 py-5 sm:py-8">
        <Link
          to="/c/$courseId"
          params={{ courseId }}
          className="inline-flex items-center gap-1 text-sm text-slate-600 dark:text-slate-300 hover:text-blue-600 mb-4"
        >
          <ArrowRight className="h-4 w-4" /> חזרה לקורס
        </Link>

        {!rows && (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 mb-2">
              העלה PDF של מבחן חדש
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
              המערכת תפרסר את הקובץ ותסמן את התשובה הנכונה לכל שאלה — לפי {course.label}.
              שאלות שלא זוהו במאגר יוצגו בלי סימון. הקובץ לא נשמר בשרת.
            </p>
            <label className="block">
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={busy}
                onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <span className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-5 py-3 cursor-pointer active:scale-[0.99]">
                <Upload className="h-5 w-5" />
                {busy ? "מעבד..." : "בחר קובץ PDF"}
              </span>
            </label>
            {status && (
              <div className="mt-4 text-sm text-slate-600 dark:text-slate-300">{status}</div>
            )}
          </div>
        )}

        {rows && (
          <>
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 mb-4 flex flex-wrap items-center gap-3 justify-between">
              <div className="text-sm text-slate-700 dark:text-slate-200">
                נמצאו <b>{foundCount}</b> מתוך <b>{rows.length}</b> שאלות במאגר
                {usedOcr && <span className="text-xs text-slate-500 mr-2">· שימוש ב-OCR</span>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportRowsToCsv(rows, course.label)}
                  disabled={rows.length === 0}
                  className="inline-flex items-center gap-1.5 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold rounded-lg px-3 py-2"
                >
                  <Download className="h-4 w-4" /> ייצוא לאקסל / Google Sheets
                </button>
                <button
                  onClick={() => setRows(null)}
                  className="text-sm bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg px-3 py-2"
                >
                  העלה קובץ אחר
                </button>
              </div>
            </div>



            {rows.length === 0 && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 rounded-xl p-4 text-amber-800 dark:text-amber-200 text-sm space-y-3">
                <div>לא זוהו שאלות בקובץ. אפשר לנסות שוב עם OCR חזק יותר (רזולוציה גבוהה, לוקח יותר זמן).</div>
                {lastFile && !strongOcr && (
                  <button
                    onClick={() => onFile(lastFile, { forceStrongOcr: true })}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 text-sm bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold rounded-lg px-3 py-2"
                  >
                    <Upload className="h-4 w-4" /> נסה שוב עם OCR חזק
                  </button>
                )}
                {strongOcr && (
                  <div className="text-xs">כבר הופעל OCR חזק. אם עדיין לא זוהה — הפורמט של ה-PDF שונה מהצפוי.</div>
                )}
                {rawSample && (
                  <details className="text-xs">
                    <summary className="cursor-pointer font-semibold">הצג דגימת טקסט שחולץ מה-PDF</summary>
                    <pre className="mt-2 whitespace-pre-wrap bg-white dark:bg-slate-900 p-2 rounded border border-amber-200 max-h-64 overflow-auto" dir="rtl">{rawSample}</pre>
                  </details>
                )}
              </div>
            )}

            <div className="space-y-3">
              {rows.map((r, i) => (
                <QuestionCard key={i} row={r} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function QuestionCard({ row }: { row: Row }) {
  const { q, m } = row;
  const letters = ["א", "ב", "ג", "ד"];
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="text-slate-900 dark:text-slate-100 font-semibold text-sm sm:text-base leading-relaxed">
          <span className="text-slate-400 mr-1">{q.num}.</span> {q.text}
        </div>
        {m.found ? (
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/50 rounded-full px-2 py-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> לפי המאגר
          </span>
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-700 rounded-full px-2 py-1">
            <HelpCircle className="h-3.5 w-3.5" /> לא נמצא במאגר
          </span>
        )}
      </div>
      <ul className="space-y-1.5">
        {q.answers.map((a, i) => {
          const isCorrect = m.found && m.correctIndex === i;
          return (
            <li
              key={i}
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
                {letters[i]}
              </span>
              <span className="text-slate-800 dark:text-slate-100 leading-relaxed pt-0.5">{a}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function csvEscape(v: string): string {
  const s = (v ?? "").replace(/\r?\n/g, " ").trim();
  return `"${s.replace(/"/g, '""')}"`;
}

function exportRowsToCsv(rows: Row[], courseLabel: string) {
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
  for (const { q, m } of rows) {
    const letter = m.found && m.correctIndex != null ? letters[m.correctIndex] : "";
    const correctText =
      m.found && m.correctIndex != null ? q.answers[m.correctIndex] ?? "" : "";
    lines.push(
      [
        String(q.num),
        q.text,
        q.answers[0] ?? "",
        q.answers[1] ?? "",
        q.answers[2] ?? "",
        q.answers[3] ?? "",
        letter,
        correctText,
        m.found ? "נמצא במאגר" : "לא נמצא",
        m.bankExamLabel ?? "",
      ]
        .map(csvEscape)
        .join(","),
    );
  }
  // UTF-8 BOM so Excel / Google Sheets detect Hebrew correctly
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `מבחן-${courseLabel}-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

