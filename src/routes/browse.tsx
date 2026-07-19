import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getExams } from "@/lib/quiz";
import { getAllItems, getAllTopics, getAllTypes } from "@/lib/browse";

export const Route = createFileRoute("/browse")({
  component: Browse,
  head: () => ({
    meta: [
      { title: "חיפוש שאלות — מאגר בריאות הציבור" },
      { name: "description", content: "חיפוש וסינון של שאלות לפי מבחן, נושא וסוג שאלה." },
    ],
  }),
});

function Browse() {
  const exams = getExams();
  const items = getAllItems();
  const topics = getAllTopics();
  const types = getAllTypes();

  const [q, setQ] = useState("");
  const [examId, setExamId] = useState("");
  const [topic, setTopic] = useState("");
  const [qType, setQType] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const terms = useMemo(
    () => q.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [q],
  );

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (examId && it.examId !== examId) return false;
      if (topic && !it.topics.includes(topic)) return false;
      if (qType && it.qType !== qType) return false;
      if (terms.length) {
        const hay = (it.text + " " + it.answers.join(" ")).toLowerCase();
        // AND across words: each word must appear in question OR answers
        for (const t of terms) if (!hay.includes(t)) return false;
      }
      return true;
    });
  }, [items, terms, examId, topic, qType]);


  const MAX = 200;
  const shown = filtered.slice(0, MAX);

  return (
    <div className="min-h-screen" dir="rtl">
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-extrabold text-slate-900">חיפוש שאלות</h1>
          <Link to="/" className="text-blue-600 hover:underline text-sm">
            → חזרה לדף הבית
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 space-y-3">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש טקסט חופשי בשאלה או בתשובות..."
            className="w-full px-4 py-3 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select label="מבחן" value={examId} onChange={setExamId}
              options={[{ v: "", l: "כל המבחנים" }, ...exams.map((e) => ({ v: e.id, l: e.label }))]} />
            <Select label="נושא" value={topic} onChange={setTopic}
              options={[{ v: "", l: "כל הנושאים" }, ...topics.map((t) => ({ v: t, l: t }))]} />
            <Select label="סוג שאלה" value={qType} onChange={setQType}
              options={[{ v: "", l: "כל הסוגים" }, ...types.map((t) => ({ v: t, l: t }))]} />
          </div>
          <div className="flex items-center justify-between text-sm text-slate-600 pt-1">
            <span>
              נמצאו <strong>{filtered.length}</strong> שאלות
              {filtered.length > MAX && ` (מוצגות ${MAX} ראשונות)`}
            </span>
            {(q || examId || topic || qType) && (
              <button
                onClick={() => { setQ(""); setExamId(""); setTopic(""); setQType(""); }}
                className="text-blue-600 hover:underline"
              >
                נקה סינון
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {shown.map((it) => {
            const open = openKey === it.key;
            return (
              <div key={it.key} className="bg-white rounded-lg border border-slate-200 shadow-sm">
                <button
                  onClick={() => setOpenKey(open ? null : it.key)}
                  className="w-full text-right p-4"
                >
                  <div className="flex flex-wrap gap-2 mb-2 text-xs">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      {it.examLabel} · #{it.num}
                    </span>
                    <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                      {it.qType}
                    </span>
                    {it.topics.map((t) => (
                      <span key={t} className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="text-slate-900 font-medium">
                    <Hilite text={it.text} terms={terms} />
                  </div>
                  <div className="text-xs text-blue-600 mt-2">
                    {open ? "הסתר תשובה ▲" : "הצג תשובה ▼"}
                  </div>
                </button>
                {open && (
                  <div className="border-t border-slate-200 p-4 bg-emerald-50">
                    <div className="text-sm text-emerald-800 font-semibold mb-1">תשובה נכונה:</div>
                    <div className="text-slate-900">
                      <Hilite text={it.correct} terms={terms} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {shown.length === 0 && (
            <div className="text-center text-slate-500 py-12">לא נמצאו שאלות תואמות.</div>
          )}
        </div>
      </div>
    </div>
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
      <span className="block text-xs font-semibold text-slate-600 mb-1">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          <mark key={i} className="bg-yellow-200 text-slate-900 rounded px-0.5">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}
