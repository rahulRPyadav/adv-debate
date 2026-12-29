import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "rp-debatehub-theme";

const validThemes = ["light", "dark", "system"];

const getSavedTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    return validThemes.includes(saved)
      ? saved
      : "light";
  } catch {
    return "light";
  }
};

const getSystemDarkMode = () => {
  return window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;
};

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getSavedTheme);

  const [systemDark, setSystemDark] = useState(
    getSystemDarkMode
  );

  const resolvedTheme =
    theme === "system"
      ? systemDark
        ? "dark"
        : "light"
      : theme;

  useLayoutEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      resolvedTheme
    );
  }, [resolvedTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Theme remains available for the current session.
    }
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleChange = (event) => {
      setSystemDark(event.matches);
    };

    setSystemDark(media.matches);

    media.addEventListener("change", handleChange);

    return () => {
      media.removeEventListener("change", handleChange);
    };
  }, []);

  const setTheme = (value) => {
    if (validThemes.includes(value)) {
      setThemeState(value);
    }
  };

  const toggleTheme = () => {
    setTheme(
      resolvedTheme === "dark" ? "light" : "dark"
    );
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme must be used inside ThemeProvider"
    );
  }

  return context;
}