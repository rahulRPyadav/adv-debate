import { useId } from "react";

import {
  Sun,
  Moon,
  Monitor,
  Check,
  Palette,
  RotateCcw,
} from "lucide-react";

import {
  useTheme,
  accentPresets,
  DEFAULT_ACCENT,
} from "../../context/ThemeContext";

const themes = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export default function AppearanceSettings() {
  const colorInputId = useId();

  const {
    theme,
    setTheme,
    accentColor,
    setAccentColor,
    resetAccentColor,
  } = useTheme();

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">

      {/* Appearance Header */}
      <h2 className="text-base font-semibold">
        Appearance
      </h2>

      <p className="mt-1 text-sm text-muted">
        Customize your application theme and accent color.
      </p>

      {/* Theme Selection */}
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

      {/* Accent Color Section */}
      <div className="mt-6 border-t border-border pt-5">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Palette size={21} />
            </div>

            <div>

              <h3 className="text-sm font-semibold">
                Accent Color
              </h3>

              <p className="mt-1 text-xs text-muted">
                Personalize buttons and interface highlights.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={resetAccentColor}
            disabled={accentColor === DEFAULT_ACCENT}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted transition hover:text-primary disabled:opacity-40"
          >

            <RotateCcw size={14} />

            Reset Color

          </button>

        </div>

        {/* Preset Colors */}
        <div className="mt-5 grid grid-cols-3 gap-3 lg:grid-cols-6">

          {accentPresets.map((preset) => {
            const active =
              accentColor === preset.color;

            return (
              <button
                key={preset.color}
                type="button"
                aria-pressed={active}
                aria-label={`${preset.label} accent color`}
                onClick={() =>
                  setAccentColor(preset.color)
                }
                className={`relative flex flex-col items-center gap-3 rounded-xl border p-3 transition-colors ${
                  active
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary"
                }`}
              >

                {active && (

                  <Check
                    size={15}
                    className="absolute right-2 top-2 text-primary"
                  />

                )}

                <span
                  className="h-9 w-9 rounded-full border border-black/10"
                  style={{
                    backgroundColor: preset.color,
                  }}
                />

                <span
                  className={`text-xs font-semibold ${
                    active
                      ? "text-primary"
                      : "text-muted"
                  }`}
                >
                  {preset.label}
                </span>

              </button>
            );
          })}

        </div>

        {/* Custom Color Picker */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background p-4">

          <div>

            <label
              htmlFor={colorInputId}
              className="text-sm font-semibold"
            >
              Custom Color
            </label>

            <p className="mt-1 text-xs text-muted">
              Choose any color to personalize your workspace.
            </p>

          </div>

          <div className="flex items-center gap-3">

            <span className="rounded-lg border border-border bg-surface px-3 py-2.5 font-mono text-xs font-semibold">
              {accentColor.toUpperCase()}
            </span>

            <input
              id={colorInputId}
              type="color"
              value={accentColor}
              onChange={(event) =>
                setAccentColor(event.target.value)
              }
              className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-surface p-1"
            />

          </div>

        </div>

        <p className="mt-3 text-xs text-muted">
          Colors are automatically adjusted for readability
          in light and dark themes. Your preference is saved
          on this browser.
        </p>

      </div>

    </section>
  );
}