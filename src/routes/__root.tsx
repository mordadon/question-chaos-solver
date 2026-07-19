import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir="rtl">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">הדף לא נמצא</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          הדף שחיפשת לא קיים או הועבר.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            חזרה לדף הבית
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4" dir="rtl">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          משהו השתבש בטעינת הדף
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          נסה לרענן או לחזור לדף הבית.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            נסה שוב
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            דף הבית
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "מאגר 400 שאלות – בריאות הציבור והקהילה" },
      {
        name: "description",
        content:
          "אתר תרגול למבחן בבריאות הציבור והקהילה — מאגר של כ-400 שאלות משמונה מבחנים, מצב תרגול עם תשובה מיידית או בחינה מלאה עם ציון בסוף.",
      },
      { property: "og:title", content: "מאגר 400 שאלות – בריאות הציבור והקהילה" },
      {
        property: "og:description",
        content: "אתר תרגול למבחן בבריאות הציבור והקהילה — מאגר של כ-400 שאלות משמונה מבחנים, מצב תרגול עם תשובה מיידית או בחינה מלאה עם ציון בסוף.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "מאגר 400 שאלות – בריאות הציבור והקהילה" },
      { name: "twitter:description", content: "אתר תרגול למבחן בבריאות הציבור והקהילה — מאגר של כ-400 שאלות משמונה מבחנים, מצב תרגול עם תשובה מיידית או בחינה מלאה עם ציון בסוף." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b2ff0f15-8945-4853-a877-536ca87069c9/id-preview-5ce4ad25--831d6c65-da60-43bf-867b-bedf70e0de94.lovable.app-1784478030322.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b2ff0f15-8945-4853-a877-536ca87069c9/id-preview-5ce4ad25--831d6c65-da60-43bf-867b-bedf70e0de94.lovable.app-1784478030322.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800&display=swap",
      },
    ],
    scripts: [
      {
        children: `try{var t=JSON.parse(localStorage.getItem('pk:theme')||'"light"');if(t==='dark')document.documentElement.classList.add('dark');var s=JSON.parse(localStorage.getItem('pk:fontScale')||'1');if(typeof s==='number')document.documentElement.style.setProperty('--font-scale',String(s));}catch(e){}`,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body style={{ fontFamily: "'Heebo', system-ui, sans-serif" }}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
    </QueryClientProvider>
  );
}
