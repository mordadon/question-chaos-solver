import publicHealthData from "./courses/public-health.json";
import traumaData from "./courses/trauma-emergency.json";
import pharmaData from "./courses/clinical-pharmacology.json";
import type { Exam } from "@/lib/quiz";

export type CourseData = { exams: Exam[]; total: number };

export type Course = {
  id: string;
  label: string;
  description?: string;
  accent?: string; // tailwind gradient classes for card
  allowUpload?: boolean; // default true — hide the PDF upload entry when false
  data: CourseData;
};

export const COURSES: Course[] = [
  {
    id: "public-health",
    label: "בריאות הציבור והקהילה",
    description: "מאגר של 400 שאלות משמונה מבחנים",
    accent: "from-sky-500 to-emerald-500",
    data: publicHealthData as CourseData,
  },
  {
    id: "trauma-emergency",
    label: "טראומה ורפואה דחופה",
    description: `מאגר של ${(traumaData as CourseData).total} שאלות מחמישה מבחנים`,
    accent: "from-rose-500 to-amber-500",
    data: traumaData as CourseData,
  },
  {
    id: "clinical-pharmacology",
    label: "פרמקולוגיה קלינית",
    description: "מאגר של 280 שאלות משבעה מבחנים · ד״ר מתן בהט",
    accent: "from-violet-500 to-fuchsia-500",
    allowUpload: false,
    data: pharmaData as CourseData,
  },
];

export function listCourses(): Course[] {
  return COURSES;
}

export function getCourse(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}
