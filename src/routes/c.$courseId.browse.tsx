import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { getCourse } from "@/data/courses";
import { getExams } from "@/lib/quiz";
import { getAllItems, getAllTopics, getAllTypes } from "@/lib/browse";
import { getMarked, getWrong, toggleMarked } from "@/lib/storage";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/c/$courseId/browse")({
  component: Browse,
  head: () => ({
    meta: [
      { title: "חיפוש שאלות" },
      { name: "description", content: "חיפוש וסינון של שאלות לפי מבחן, נושא וסוג שאלה." },
    ],
  }),
});

function Browse() {
  const { courseId } = Route.useParams();
  const course = getCourse(courseId);
  const exams = useMemo(() => (course ? getExams(courseId) : []), [courseId, course]);
  const items = useMemo(() => (course ? getAllItems(courseId) : []), [courseId, course]);
  const topics = useMemo(() => (course ? getAllTopics(courseId) : []), [courseId, course]);
  const types = useMemo(() => (course ? getAllTypes(courseId) : []), [courseId, course]);

  const [q, setQ] = useState("");
  const [examId, setExamId] = useState("");
  const [topic, setTopic] = useState("");
  const [qType, setQType] = useState("");
  const [special, setSpecial] = useState<"" | "starred" | "wrong">("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const [wrongSet, setWrongSet] = useState<Set<string>>(new Set());

  useEffect(() => {
    setMarks(new Set(getMarked(courseId)));
    setWrongSet(new Set(getWrong(courseId)));
  }, [courseId]);

  const terms = useMemo(
    () => q.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [q],
  );

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (examId && it.examId !== examId) return false;
      if (topic && !it.topics.includes(topic)) return false;
      if (qType && it.qType !== qType) return false;
      if (special === "starred" && !marks.has(it.key)) return false;
      if (special === "wrong" && !wrongSet.has(it.key)) return false;
      if (terms.length) {
        const hay = (it.text + " " + it.answers.join(" ")).toLowerCase();
        for (const t of terms) if (!hay.includes(t)) return false;
      }
      return true;
    });
  }, [items, terms, examId, topic, qType, special, marks, wrongSet]);

  const MAX = 200;
  const shown = filtered.slice(0, MAX);
  const hasFilter = q || examId || topic || qType || special;

  if (!course) {
    return (
      <div className="p-8 text-center" dir="rtl">
        קורס לא נמצא. <Link to="/" className="text-blue-600 underline">חזרה</Link>
      </div>
    );
  }

  return (
    <div className="app-page" data-course={courseId} dir="rtl">
      <TopBar title="חיפוש שאלות" backTo={{ to: "/c/$courseId", params: { courseId } }} />

      <div className="mx-auto max-w-5xl px-3 py-4">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-3 mb-4 space-y-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש בשאלה או בתשובות..."
            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex flex-wrap gap-2">
            <Pill active={special === ""} onClick={() => setSpecial("")}>הכול</Pill>
            <Pill active={special === "starred"} onClick={() => setSpecial("starred")}>
              ⭐ מסומנות ({marks.size})
            </Pill>
            <Pill active={special === "wrong"} onClick={() => setSpecial("wrong")}>
              טעויות ({wrongSet.size})
            </Pill>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Select label="מבחן" value={examId} onChange={setExamId}
              options={[{ v: "", l: "כל המבחנים" }, ...exams.map((e) => ({ v: e.id, l: e.label }))]} />
            <Select label="נושא" value={topic} onChange={setTopic}
              options={[{ v: "", l: "כל הנושאים" }, ...topics.map((t) => ({ v: t, l: t }))]} />
            <Select label="סוג" value={qType} onChange={setQType}
              options={[{ v: "", l: "כל הסוגים" }, ...types.map((t) => ({ v: t, l: t }))]} />
          </div>
          <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300 pt-1">
            <span>
              נמצאו <strong>{filtered.length}</strong>
              {filtered.length > MAX && ` (מוצגות ${MAX})`}
            </span>
            {hasFilter && (
              <button
                onClick={() => { setQ(""); setExamId(""); setTopic(""); setQType(""); setSpecial(""); }}
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                נקה
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {shown.map((it) => {
            const open = openKey === it.key;
            const starred = marks.has(it.key);
            return (
              <div key={it.key} className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-start p-3 gap-2">
                  <button
                    onClick={() => {
                      const now = toggleMarked(courseId, it.key);
                      const s = new Set(marks);
                      if (now) s.add(it.key); else s.delete(it.key);
                      setMarks(s);
                    }}
                    className={`p-1 shrink-0 ${starred ? "text-amber-500" : "text-slate-300 dark:text-slate-500"}`}
                    aria-label="סמן"
                  >
                    <Star className={`h-5 w-5 ${starred ? "fill-current" : ""}`} />
                  </button>
                  <button
                    onClick={() => setOpenKey(open ? null : it.key)}
                    className="flex-1 text-right min-w-0"
                  >
                    <div className="flex flex-wrap gap-1.5 mb-1.5 text-[10px]">
                      <span className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-1.5 py-0.5 rounded">
                        {it.examLabel} · #{it.num}
                      </span>
                      <span className="bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded">
                        {it.qType}
                      </span>
                      {it.topics.slice(0, 2).map((t) => (
                        <span key={t} className="bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded">
                          {t}
                        </span>
                      ))}
                      {wrongSet.has(it.key) && (
                        <span className="bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded">
                          נכשלת
                        </span>
                      )}
                    </div>
                    <div dir="auto" className="bidi-text text-sm font-medium text-slate-900 dark:text-slate-100">
                      <Hilite text={it.text} terms={terms} />
                    </div>
                  </button>
                </div>
                {open && (
                  <div className="border-t border-slate-100 dark:border-slate-700 p-3 space-y-1 text-sm">
                    {it.answers.map((a, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded ${
                          i === 0
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium"
                            : "text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        <span className="font-bold">{["א", "ב", "ג", "ד"][i]}.</span>{" "}
                        <bdi><Hilite text={a} terms={terms} /></bdi>
                        {i === 0 && <span className="mr-1">✓</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {shown.length === 0 && (
            <div className="text-center text-slate-500 dark:text-slate-400 py-12">
              לא נמצאו שאלות תואמות.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
        active
          ? "bg-blue-600 text-white"
          : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

function Select({
  label, value, onChange, options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {options.map((o) => (
          <option key={o.v} value={o.v}>{o.l}</option>
        ))}
      </select>
    </label>
  );
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Hilite({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.map(escapeRe).join("|")})`, "gi");
  const parts = text.split(re);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-yellow-200 dark:bg-yellow-500/40 text-slate-900 dark:text-yellow-100 rounded px-0.5">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
