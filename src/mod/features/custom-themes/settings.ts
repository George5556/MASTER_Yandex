export interface CustomThemeEffects {
  opacity: number;
  blur: number;
  rounding: number;
}

export interface CustomThemePreset extends CustomThemeEffects {
  id: string;
  name: string;
  accent: string;
}

export const CUSTOM_THEME_KEYS = {
  enabled: "custom-themes/enabled",
  accent: "custom-themes/accent",
  playerColorsReplace: "custom-themes/playerColorsReplace",
  disableVibeAnimation: "custom-themes/disableVibeAnimation",
  disableExplicitMark: "custom-themes/disableExplicitMark",
  hideMenuItems: "custom-themes/hideMenuItems",
  opacity: "custom-themes/opacity",
  blur: "custom-themes/blur",
  rounding: "custom-themes/rounding",
  presets: "custom-themes/presets",
} as const;

export const DEFAULT_CUSTOM_THEME_ACCENT = "#4A9EFF";

// Same presets as in the "Интерфейс и тема" card, keeping existing colors in sync.
export const CUSTOM_THEME_ACCENT_PRESETS = ["#fed42b", "#4A9EFF", "#34c72c", "#e74343", "#b74bd9", "#f161c4"] as const;

export const CUSTOM_THEME_LIMITS = {
  opacity: { min: 35, max: 100, step: 1, fallback: 100 },
  blur: { min: 0, max: 30, step: 1, fallback: 0 },
  rounding: { min: 0, max: 28, step: 1, fallback: 0 },
} as const;

export const MAX_CUSTOM_THEME_PRESETS = 24;
export const MAX_CUSTOM_THEME_PRESET_NAME = 40;

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function toHex6(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return null;

  const hex = trimmed.slice(1);
  const expanded =
    hex.length === 3
      ? hex
          .split("")
          .map((char) => char + char)
          .join("")
      : hex;

  return `#${expanded.toLowerCase()}`;
}

/**
 * Returns a safe CSS hex color (or null). Known presets keep their original casing
 * so the old "Интерфейс и тема" card still highlights the selected swatch.
 */
export function normalizeAccentColor(value: unknown): string | null {
  const hex6 = toHex6(value);
  if (!hex6) return null;

  const preset = CUSTOM_THEME_ACCENT_PRESETS.find((color) => color.toLowerCase() === hex6);
  return preset ?? hex6;
}

export function parseAccentDraft(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  return normalizeAccentColor(candidate);
}

export function normalizeThemeNumber(value: unknown, limits: { min: number; max: number; fallback: number }): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return limits.fallback;
  return Math.min(limits.max, Math.max(limits.min, Math.round(value)));
}

export function normalizePresets(value: unknown): CustomThemePreset[] {
  if (!Array.isArray(value)) return [];

  const presets: CustomThemePreset[] = [];

  for (const item of value) {
    if (!item || typeof item !== "object") continue;

    const raw = item as Record<string, unknown>;
    const accent = normalizeAccentColor(raw.accent);
    const name = typeof raw.name === "string" ? raw.name.trim().slice(0, MAX_CUSTOM_THEME_PRESET_NAME) : "";

    if (!accent || !name) continue;

    const id =
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : `preset-${presets.length + 1}-${Date.now().toString(36)}`;

    presets.push({
      id,
      name,
      accent,
      opacity: normalizeThemeNumber(raw.opacity, CUSTOM_THEME_LIMITS.opacity),
      blur: normalizeThemeNumber(raw.blur, CUSTOM_THEME_LIMITS.blur),
      rounding: normalizeThemeNumber(raw.rounding, CUSTOM_THEME_LIMITS.rounding),
    });

    if (presets.length >= MAX_CUSTOM_THEME_PRESETS) break;
  }

  return presets;
}
