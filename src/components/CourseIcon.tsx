import { BookOpen, HeartPulse, Pill, Siren, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "public-health": HeartPulse,
  "trauma-emergency": Siren,
  "clinical-pharmacology": Pill,
};

/** The course's own icon on a tile in the course colours. Needs data-course on an ancestor. */
export function CourseIcon({ courseId, className }: { courseId: string; className?: string }) {
  const Icon = ICONS[courseId] ?? BookOpen;
  return (
    <span
      className={cn(
        "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-course-gradient text-on-accent shadow-soft",
        className,
      )}
    >
      <Icon className="h-[55%] w-[55%]" strokeWidth={2.2} />
    </span>
  );
}
