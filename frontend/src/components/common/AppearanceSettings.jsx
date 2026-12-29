import { Sun, Moon, Monitor } from "lucide-react";

import { useTheme } from "../../context/ThemeContext";

const themes = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export default function AppearanceSettings() {
  const { theme, setTheme } = useTheme();

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">

      <h2 className="text-base font-semibold">
        Appearance
      </h2>

      <p className="mt-1 text-sm text-muted">
        Choose your preferred application theme.
      </p>

      <div className="mt-5 grid grid-cols-3 gap-3">

        {themes.map(({ id, label, icon: Icon }) => (

          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            aria-pressed={theme === id}
            className={`flex flex-col items-center gap-3 rounded-xl border p-4 transition-colors ${
              theme === id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-background text-muted hover:border-primary"
            }`}
          >
            <Icon size={24} />

            <span className="text-xs font-semibold sm:text-sm">
              {label}
            </span>
          </button>

        ))}

      </div>

      {theme === "system" && (
        <p className="mt-4 text-xs text-muted">
          Your theme automatically follows your device settings.
        </p>
      )}

    </section>
  );
}