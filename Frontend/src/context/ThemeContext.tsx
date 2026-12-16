import { createContext, useContext, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const KEY = "wellnest.theme";
const device = window.matchMedia("(prefers-color-scheme: dark)");

const onDeviceChange = (callback: () => void) => {
  device.addEventListener("change", callback);
  return () => device.removeEventListener("change", callback);
};

// Null until someone chooses, which includes the "default" saved by older versions
const asChoice = (saved: string | null): Theme | null => (saved === "light" || saved === "dark" ? saved : null);

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/** Follows the device until someone picks light or dark, then remembers that. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState(() => asChoice(localStorage.getItem(KEY)));
  const deviceIsDark = useSyncExternalStore(onDeviceChange, () => device.matches);
  const theme = choice ?? (deviceIsDark ? "dark" : "light");

  // Before the browser paints, so the switch animation captures the new colours
  useLayoutEffect(() => {
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
  }, [theme]);

  // Chosen in another tab
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY) setChoice(asChoice(event.newValue));
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = (next: Theme) => {
    localStorage.setItem(KEY, next);
    setChoice(next);
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
