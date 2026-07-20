import publicHealthData from "./courses/public-health.json";
import type { Exam } from "@/lib/quiz";

export type CourseData = { exams: Exam[]; total: number };

export type Course = {
  id: string;
  label: string;
  description?: string;
  data: CourseData;
};

export const COURSES: Course[] = [
  {
    id: "public-health",
    label: "בריאות הציבור והקהילה",
    description: "מאגר של 400 שאלות משמונה מבחנים",
    data: publicHealthData as CourseData,
  },
];

export function listCourses(): Course[] {
  return COURSES;
}

export function getCourse(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}
