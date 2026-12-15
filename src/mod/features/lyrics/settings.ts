export interface LyricsSettings {
  enabled: boolean;
  preferSynced: boolean;
  unlockNonMusic: boolean;
  useLrclib: boolean;
  offsetMs: number;
}

export const LYRICS_SETTINGS_KEYS = {
  enabled: "lyrics/enabled",
  preferSynced: "lyrics/preferSynced",
  unlockNonMusic: "lyrics/unlockNonMusic",
  useLrclib: "lyrics/useLrclib",
  offsetMs: "lyrics/offsetMs",
} as const;

export const LYRICS_OFFSET_LIMITS = {
  minMs: -10_000,
  maxMs: 10_000,
  stepMs: 500,
} as const;

const DEFAULT_SETTINGS: LyricsSettings = {
  enabled: true,
  preferSynced: true,
  unlockNonMusic: false,
  useLrclib: true,
  offsetMs: 0,
};

let currentSettings: LyricsSettings = { ...DEFAULT_SETTINGS };
let settingsLoadingPromise: Promise<void> | null = null;
let offsetUpdatedLocally = false;

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function normalizeLyricsOffsetMs(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_SETTINGS.offsetMs;
  const rounded = Math.round(value);
  return Math.min(LYRICS_OFFSET_LIMITS.maxMs, Math.max(LYRICS_OFFSET_LIMITS.minMs, rounded));
}

async function loadSettings(): Promise<void> {
  const [enabled, preferSynced, unlockNonMusic, useLrclib, offsetMs] = await Promise.all([
    window.yandexMusicMod.getStorageValue(LYRICS_SETTINGS_KEYS.enabled),
    window.yandexMusicMod.getStorageValue(LYRICS_SETTINGS_KEYS.preferSynced),
    window.yandexMusicMod.getStorageValue(LYRICS_SETTINGS_KEYS.unlockNonMusic),
    window.yandexMusicMod.getStorageValue(LYRICS_SETTINGS_KEYS.useLrclib),
    window.yandexMusicMod.getStorageValue(LYRICS_SETTINGS_KEYS.offsetMs),
  ]);

  currentSettings = {
    enabled: readBoolean(enabled, DEFAULT_SETTINGS.enabled),
    preferSynced: readBoolean(preferSynced, DEFAULT_SETTINGS.preferSynced),
    unlockNonMusic: readBoolean(unlockNonMusic, DEFAULT_SETTINGS.unlockNonMusic),
    useLrclib: readBoolean(useLrclib, DEFAULT_SETTINGS.useLrclib),
    offsetMs: offsetUpdatedLocally ? currentSettings.offsetMs : normalizeLyricsOffsetMs(offsetMs),
  };
}

export function ensureSettingsLoaded(): Promise<void> {
  if (!settingsLoadingPromise) {
    settingsLoadingPromise = loadSettings().catch((error) => {
      console.error("[Lyrics] Failed to load settings:", error);
    });
  }

  return settingsLoadingPromise;
}

export function getSettings(): LyricsSettings {
  return currentSettings;
}

export function getLyricsOffsetMs(): number {
  return currentSettings.offsetMs;
}

export function updateLyricsOffsetMs(offsetMs: number): number {
  const next = normalizeLyricsOffsetMs(offsetMs);
  offsetUpdatedLocally = true;
  currentSettings = { ...currentSettings, offsetMs: next };
  return next;
}

export function saveLyricsOffsetMs(offsetMs: number): number {
  const next = updateLyricsOffsetMs(offsetMs);
  window.yandexMusicMod.setStorageValue(LYRICS_SETTINGS_KEYS.offsetMs, next);
  return next;
}

export function initSettings(): void {
  void ensureSettingsLoaded();

  window.yandexMusicMod.onStorageChanged((key: string, value: unknown) => {
    switch (key) {
      case LYRICS_SETTINGS_KEYS.enabled:
        currentSettings = { ...currentSettings, enabled: readBoolean(value, DEFAULT_SETTINGS.enabled) };
        break;
      case LYRICS_SETTINGS_KEYS.preferSynced:
        currentSettings = { ...currentSettings, preferSynced: readBoolean(value, DEFAULT_SETTINGS.preferSynced) };
        break;
      case LYRICS_SETTINGS_KEYS.unlockNonMusic:
        currentSettings = {
          ...currentSettings,
          unlockNonMusic: readBoolean(value, DEFAULT_SETTINGS.unlockNonMusic),
        };
        break;
      case LYRICS_SETTINGS_KEYS.useLrclib:
        currentSettings = {
          ...currentSettings,
          useLrclib: readBoolean(value, DEFAULT_SETTINGS.useLrclib),
        };
        break;
      case LYRICS_SETTINGS_KEYS.offsetMs:
        currentSettings = {
          ...currentSettings,
          offsetMs: normalizeLyricsOffsetMs(value),
        };
        break;
    }
  });
}
