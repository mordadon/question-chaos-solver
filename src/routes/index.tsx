import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ChevronLeft } from "lucide-react";
import { listCourses } from "@/data/courses";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/")({
  component: CoursePicker,
  head: () => ({
    meta: [
      { title: "לומדים עם מור  למבחנים - מאגר שאלות לתרגול" },
      {
        name: "description",
        content: "בחר קורס לתרגול: מאגר שאלות, מבחנים מלאים, סימון שאלות ומעקב טעויות.",
      },
    ],
  }),
});

function CoursePicker() {
  const courses = listCourses();

  return (
    <div className="min-h-screen" dir="rtl">
      <TopBar title="הקורסים שלי" />

      <div className="mx-auto max-w-3xl px-3 py-6 sm:py-10">
        <header className="text-center mb-6 sm:mb-10">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-50 mb-2">
            בחר קורס לתרגול
          </h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base">
            כל קורס עם המבחנים, ההיסטוריה והשאלות המסומנות שלו
          </p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {courses.map((c) => {
            const examCount = c.data.exams.length;
            const grad = c.accent ?? "from-blue-500 to-indigo-600";
            return (
              <Link
                key={c.id}
                to="/c/$courseId"
                params={{ courseId: c.id }}
                className="group relative overflow-hidden bg-white/90 dark:bg-slate-800/90 backdrop-blur hover:bg-white dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm hover:shadow-lg transition active:scale-[0.99]"
              >
                <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-l ${grad}`} />
                <div className="flex items-start gap-3">
                  <div className={`shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br ${grad} grid place-items-center text-white shadow-md`}>
                    <BookOpen className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-900 dark:text-slate-100 text-lg leading-tight">
                      {c.label}
                    </div>
                    {c.description && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {c.description}
                      </div>
                    )}
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-2 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700">{c.data.total} שאלות</span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700">{examCount} מבחנים</span>
                    </div>
                  </div>
                  <ChevronLeft className="h-5 w-5 text-slate-300 dark:text-slate-500 shrink-0 mt-1 group-hover:text-slate-500 transition" />
                </div>
              </Link>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
          רוצה להוסיף קורס נוסף? שלח את קבצי המבחנים ונוסיף אותו לרשימה.
        </p>
      </div>
    </div>
  );
}
