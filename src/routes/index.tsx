import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { getExams, getTotal } from "@/lib/quiz";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const exams = getExams();
  const total = getTotal();
  const [mode, setMode] = useState<"immediate" | "final">("immediate");

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <header className="text-center mb-10">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-2">
            מאגר שאלות — בריאות הציבור והקהילה
          </h1>
          <p className="text-slate-600 text-lg">
            {total} שאלות משמונה מבחנים. בחר מצב תרגול והתחל.
          </p>
          <div className="mt-4">
            <Link
              to="/browse"
              className="inline-block bg-white border border-slate-300 hover:border-blue-500 hover:text-blue-700 text-slate-700 rounded-lg px-5 py-2 text-sm font-semibold shadow-sm transition"
            >
              🔍 חיפוש שאלות לפי מבחן, נושא או סוג
            </Link>
          </div>
        </header>

        <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-3">מצב תרגול</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                mode === "immediate"
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="mode"
                checked={mode === "immediate"}
                onChange={() => setMode("immediate")}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-slate-900">תשובה מיידית</div>
                <div className="text-sm text-slate-600">
                  אחרי כל תשובה — רואים מיד אם נכון או לא.
                </div>
              </div>
            </label>
            <label
              className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition ${
                mode === "final"
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <input
                type="radio"
                name="mode"
                checked={mode === "final"}
                onChange={() => setMode("final")}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-slate-900">בחינה מלאה</div>
                <div className="text-sm text-slate-600">
                  עונים על הכול, מקבלים ציון וסקירת שגיאות בסוף.
                </div>
              </div>
            </label>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 mb-3">מבחן ארוך</h2>
          <Link
            to="/quiz/$mode"
            params={{ mode: "all" }}
            search={{ feedback: mode }}
            className="block bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl p-6 shadow-md transition"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold mb-1">
                  כל {total} השאלות — מעורבב
                </div>
                <div className="text-blue-100">
                  כל השאלות מכל המבחנים בסדר אקראי
                </div>
              </div>
              <div className="text-4xl opacity-70">←</div>
            </div>
          </Link>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-3">מבחנים בנפרד</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {exams.map((e) => (
              <Link
                key={e.id}
                to="/quiz/$mode"
                params={{ mode: e.id }}
                search={{ feedback: mode }}
                className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-lg p-4 shadow-sm transition group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900 group-hover:text-blue-700">
                      {e.label}
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      {e.questions.length} שאלות
                    </div>
                  </div>
                  <div className="text-2xl text-slate-300 group-hover:text-blue-500">
                    ←
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-12 text-center text-xs text-slate-400">
          <p>בכל השאלות התשובה הנכונה היא זו שהופיעה בטופס 0 כתשובה א׳.</p>
        </footer>
      </div>
    </div>
  );
}
