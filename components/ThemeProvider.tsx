"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type Theme = "light" | "dark";
type ThemeContextValue = { theme: Theme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "ekinerja-theme";
const THEME_EVENT = "ekinerja-theme-change";

function getThemeSnapshot(): Theme {
  return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
}

function subscribeToTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    (): Theme => "light",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const rememberPointer = (event: PointerEvent) => {
      document.documentElement.style.setProperty("--theme-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--theme-y", `${event.clientY}px`);
    };
    const rememberKeyboard = () => {
      document.documentElement.style.setProperty("--theme-x", "50vw");
      document.documentElement.style.setProperty("--theme-y", "36px");
    };

    window.addEventListener("pointerdown", rememberPointer, { passive: true });
    window.addEventListener("keydown", rememberKeyboard);
    return () => {
      window.removeEventListener("pointerdown", rememberPointer);
      window.removeEventListener("keydown", rememberKeyboard);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = getThemeSnapshot() === "dark" ? "light" : "dark";

    const updateTheme = () => {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
      document.documentElement.classList.toggle("dark", nextTheme === "dark");
      window.dispatchEvent(new Event(THEME_EVENT));
    };

    const transitionApi = (
      document as Document & {
        startViewTransition?: (callback: () => void) => {
          finished: Promise<void>;
        };
      }
    ).startViewTransition;

    if (transitionApi && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      transitionApi.call(document, updateTheme);
    } else {
      updateTheme();
    }
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
