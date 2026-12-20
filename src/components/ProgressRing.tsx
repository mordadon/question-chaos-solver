import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Success level of a percentage, used for colours across the app. */
export type Level = "none" | "danger" | "warning" | "success";
export function levelOf(pct: number | null): Level {
  if (pct === null) return "none";
  if (pct >= 80) return "success";
  if (pct >= 60) return "warning";
  return "danger";
}
export const LEVEL_TEXT: Record<Level, string> = {
  none: "text-muted-foreground",
  danger: "text-danger",
  warning: "text-warning",
  success: "text-success",
};
export const LEVEL_SOFT: Record<Level, string> = {
  none: "bg-muted text-muted-foreground",
  danger: "bg-danger-soft text-danger-ink",
  warning: "bg-warning-soft text-warning-ink",
  success: "bg-success-soft text-success-ink",
};
export const LEVEL_BG: Record<Level, string> = {
  none: "bg-muted-foreground",
  danger: "bg-danger",
  warning: "bg-warning",
  success: "bg-success",
};

export function ProgressRing({
  value,
  size = 36,
  stroke = 4,
  className,
  trackClassName = "text-muted",
  children,
}: {
  value: number; // 0-100
  size?: number;
  stroke?: number;
  className?: string; // sets the ring colour through text colour
  trackClassName?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} stroke="currentColor" className={trackClassName} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          stroke="currentColor"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      {children !== undefined && <span className="absolute inset-0 grid place-items-center">{children}</span>}
    </span>
  );
}

export function ProgressBar({
  value,
  label,
  className,
  barClassName = "bg-course-gradient",
}: {
  value: number; // 0-100
  label: string;
  className?: string;
  barClassName?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={label}
      className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", barClassName)} style={{ width: `${v}%` }} />
    </div>
  );
}
