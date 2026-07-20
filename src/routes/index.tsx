import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ChevronLeft } from "lucide-react";
import { listCourses } from "@/data/courses";
import { TopBar } from "@/components/TopBar";

export const Route = createFileRoute("/")({
  component: CoursePicker,
  head: () => ({
    meta: [
      { title: "בחירת קורס — מאגר שאלות ותרגול" },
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
            return (
              <Link
                key={c.id}
                to="/c/$courseId"
                params={{ courseId: c.id }}
                className="group bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm transition active:scale-[0.99]"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 h-11 w-11 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 grid place-items-center text-white">
                    <BookOpen className="h-5 w-5" />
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
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                      {c.data.total} שאלות · {examCount} מבחנים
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
