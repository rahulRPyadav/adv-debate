import { Sun, Moon } from "lucide-react";

import { useTheme } from "../../context/ThemeContext";

export default function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useTheme();

  const isDark = resolvedTheme === "dark";

  const label = isDark
    ? "Switch to light mode"
    : "Switch to dark mode";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="
        flex h-10 w-10 shrink-0
        items-center justify-center
        rounded-xl border border-border
        bg-surface text-muted
        transition-colors
        hover:bg-background hover:text-primary
        focus-visible:outline-2
        focus-visible:outline-primary
      "
    >
      {isDark ? (
        <Sun size={20} />
      ) : (
        <Moon size={20} />
      )}
    </button>
  );
}