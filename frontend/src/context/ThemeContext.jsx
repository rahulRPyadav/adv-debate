import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";

const ThemeContext = createContext(null);

const STORAGE_KEY = "rp-debatehub-theme";
const ACCENT_STORAGE_KEY = "rp-debatehub-accent";

export const DEFAULT_ACCENT = "#c27043";

export const accentPresets = [
  { label: "Original", color: "#c27043" },
  { label: "Purple", color: "#8b5cf6" },
  { label: "Blue", color: "#3b82f6" },
  { label: "Green", color: "#16a34a" },
  { label: "Rose", color: "#e11d48" },
  { label: "Teal", color: "#0d9488" },
];

const validThemes = ["light", "dark", "system"];

// ==========================================
// COLOR UTILITIES
// ==========================================

const normalizeHex = (value) =>
  typeof value === "string" &&
  /^#[0-9a-f]{6}$/i.test(value)
    ? value.toLowerCase()
    : null;

const hexToRgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const mixColors = (first, second, amount) => {
  const a = hexToRgb(first);
  const b = hexToRgb(second);

  return (
    "#" +
    a
      .map((value, index) =>
        Math.round(
          value + (b[index] - value) * amount
        )
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
  );
};

const luminance = (hex) => {
  const rgb = hexToRgb(hex).map((value) => {
    const channel = value / 255;

    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });

  return (
    0.2126 * rgb[0] +
    0.7152 * rgb[1] +
    0.0722 * rgb[2]
  );
};

const contrastRatio = (first, second) => {
  const a = luminance(first);
  const b = luminance(second);

  return (
    (Math.max(a, b) + 0.05) /
    (Math.min(a, b) + 0.05)
  );
};


const createAccentPalette = (accent, theme) => {
  const dark = theme === "dark";

  const surface = dark ? "#202020" : "#ffffff";
  const background = dark ? "#141414" : "#f8f7f4";
  const heading = dark ? "#f5f5f4" : "#292524";
  const foreground = dark ? "#141414" : "#ffffff";

  const direction = dark ? "#ffffff" : "#000000";

  const initialColor =
    dark && accent === DEFAULT_ACCENT
      ? "#e29a72"
      : accent;

  let primary = direction;

  for (let step = 0; step <= 100; step++) {
    const candidate = mixColors(
      initialColor,
      direction,
      step / 100
    );

    const candidateSoft = mixColors(
      surface,
      candidate,
      dark ? 0.16 : 0.10
    );

    if (
      contrastRatio(candidate, surface) >= 4.5 &&
      contrastRatio(candidate, background) >= 4.5 &&
      contrastRatio(candidate, candidateSoft) >= 4.5 &&
      contrastRatio(heading, candidateSoft) >= 4.5 &&
      contrastRatio(foreground, candidate) >= 4.5
    ) {
      primary = candidate;
      break;
    }
  }

  return {
    primary,

    hover: mixColors(
      primary,
      direction,
      0.15
    ),

    foreground,

    soft: mixColors(
      surface,
      primary,
      dark ? 0.16 : 0.10
    ),
  };
};


// ==========================================
// SAVED PREFERENCES
// ==========================================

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

const getSavedAccent = () => {
  try {
    return (
      normalizeHex(
        localStorage.getItem(ACCENT_STORAGE_KEY)
      ) || DEFAULT_ACCENT
    );
  } catch {
    return DEFAULT_ACCENT;
  }
};

const getSystemDarkMode = () =>
  window.matchMedia(
    "(prefers-color-scheme: dark)"
  ).matches;

// ==========================================
// THEME PROVIDER
// ==========================================

export function ThemeProvider({ children }) {
  const [theme, setThemeState] =
    useState(getSavedTheme);

  const [accentColor, setAccentState] =
    useState(getSavedAccent);

  const [systemDark, setSystemDark] =
    useState(getSystemDarkMode);

  const resolvedTheme =
    theme === "system"
      ? systemDark
        ? "dark"
        : "light"
      : theme;

  // Apply theme and accent colors
  useLayoutEffect(() => {
    const root = document.documentElement;

    root.setAttribute(
      "data-theme",
      resolvedTheme
    );

    const palette = createAccentPalette(
      accentColor,
      resolvedTheme
    );

    root.style.setProperty(
      "--color-primary",
      palette.primary
    );

    root.style.setProperty(
      "--color-primary-hover",
      palette.hover
    );

    root.style.setProperty(
      "--color-primary-foreground",
      palette.foreground
    );

    root.style.setProperty(
      "--color-primary-soft",
      palette.soft
    );
  }, [resolvedTheme, accentColor]);

  // Save preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);

      localStorage.setItem(
        ACCENT_STORAGE_KEY,
        accentColor
      );
    } catch {
      // Preferences remain active for this session.
    }
  }, [theme, accentColor]);

  // Follow system appearance
  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-color-scheme: dark)"
    );

    const handleChange = (event) => {
      setSystemDark(event.matches);
    };

    setSystemDark(media.matches);

    media.addEventListener(
      "change",
      handleChange
    );

    return () =>
      media.removeEventListener(
        "change",
        handleChange
      );
  }, []);

  const setTheme = (value) => {
    if (validThemes.includes(value)) {
      setThemeState(value);
    }
  };

  const toggleTheme = () => {
    setTheme(
      resolvedTheme === "dark"
        ? "light"
        : "dark"
    );
  };

  const setAccentColor = (value) => {
    const color = normalizeHex(value);

    if (color) {
      setAccentState(color);
    }
  };

  const resetAccentColor = () => {
    setAccentState(DEFAULT_ACCENT);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,

        accentColor,
        setAccentColor,
        resetAccentColor,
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