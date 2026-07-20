import { useEffect, useState } from "react";
import {
  applyFontScale,
  applyTheme,
  getFontScale,
  getTheme,
  migrateLegacyStorage,
  setFontScale as writeScale,
  setTheme as writeTheme,
  type Theme,
} from "@/lib/storage";

export function useAppSettings() {
  const [theme, setThemeState] = useState<Theme>("light");
  const [scale, setScaleState] = useState<number>(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    migrateLegacyStorage();
    const t = getTheme();
    const s = getFontScale();
    setThemeState(t);
    setScaleState(s);
    applyTheme(t);
    applyFontScale(s);
    setReady(true);
  }, []);

  return {
    ready,
    theme,
    scale,
    toggleTheme: () => {
      const next: Theme = theme === "dark" ? "light" : "dark";
      setThemeState(next);
      writeTheme(next);
    },
    bumpScale: (delta: number) => {
      const next = Math.min(1.4, Math.max(0.9, +(scale + delta).toFixed(2)));
      setScaleState(next);
      writeScale(next);
    },
  };
}
