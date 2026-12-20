import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-sm animate-rise flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-course-soft text-course-ink">{icon}</div>
      <h2 className="text-lg font-extrabold text-foreground">{title}</h2>
      {text && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Placeholder shown while a screen is being prepared. */
export function ScreenSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-3 py-6" aria-busy="true" aria-label="טוען">
      <div className="skeleton mb-4 h-3 w-full" />
      <div className="surface p-5">
        <div className="skeleton mb-3 h-3 w-1/3" />
        <div className="skeleton mb-2 h-5 w-full" />
        <div className="skeleton mb-6 h-5 w-2/3" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton mb-2.5 h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
