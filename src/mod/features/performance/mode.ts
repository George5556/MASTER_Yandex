export type PerformanceModeSetting = "off" | "auto" | "on";

export interface PerformanceState {
  mode: PerformanceModeSetting;
  loaded: boolean;
  /** Облегчённый режим активен сейчас (вручную или по авто-монитору). */
  lite: boolean;
  /** Облегчённый режим включён автоматическим монитором FPS. */
  autoLite: boolean;
}

export const PERFORMANCE_MODE_KEY = "performance/mode";
export const PERFORMANCE_LITE_CLASS = "mod-performance-lite";
export const PERFORMANCE_MODES: readonly PerformanceModeSetting[] = ["off", "auto", "on"];

export const PERFORMANCE_MODE_LABELS: Record<PerformanceModeSetting, string> = {
  off: "Выключен",
  auto: "Автоматически по FPS",
  on: "Всегда включён",
};

// Гистерезис: включаем лёгкий режим при устойчивом падении ниже 40 FPS,
// выключаем только после устойчивого восстановления выше 50 FPS.
const LOW_FPS = 40;
const HIGH_FPS = 50;
const SAMPLE_MS = 1000;
const LOW_CONFIRM_MS = 3000;
const HIGH_CONFIRM_MS = 6000;
const HIGH_CONFIRM_MAX_MS = 24000;
// Если после выключения лёгкий режим быстро понадобился снова, в следующий
// раз проверяем восстановление дольше — чтобы не переключать эффекты туда-сюда.
const RELAPSE_WINDOW_MS = 45000;
const COOLDOWN_MS = 10000;

let mode: PerformanceModeSetting = "off";
let loaded = false;
let autoLite = false;
let initialized = false;
let loadPromise: Promise<void> | null = null;
let loadVersion = 0;
let lastFps: number | null = null;

let currentState: PerformanceState = { mode: "off", loaded: false, lite: false, autoLite: false };
const listeners = new Set<(state: PerformanceState) => void>();

// Состояние монитора FPS (rAF работает только в режиме auto и активном окне).
let monitorRunning = false;
let rafId: number | null = null;
let lastFrameTime = 0;
let sampleStart = 0;
let sampleFrames = 0;
let lowMs = 0;
let highMs = 0;
let cooldownUntil = 0;
let lastLiteExitAt = 0;
let recoveryConfirmMs = HIGH_CONFIRM_MS;

export function normalizePerformanceMode(value: unknown): PerformanceModeSetting {
  return value === "off" || value === "auto" || value === "on" ? value : "off";
}

function computeLite(): boolean {
  return mode === "on" || (mode === "auto" && autoLite);
}

function syncDocument(): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle(PERFORMANCE_LITE_CLASS, computeLite());
}

function publish(): void {
  const lite = computeLite();

  if (
    currentState.mode === mode &&
    currentState.loaded === loaded &&
    currentState.lite === lite &&
    currentState.autoLite === autoLite
  ) {
    return;
  }

  currentState = { mode, loaded, lite, autoLite };
  syncDocument();

  for (const listener of Array.from(listeners)) {
    try {
      listener(currentState);
    } catch (error) {
      console.error("[Performance] Listener failed:", error);
    }
  }
}

function resetMonitorStats(): void {
  lastFrameTime = 0;
  sampleStart = 0;
  sampleFrames = 0;
  lowMs = 0;
  highMs = 0;
}

function stopMonitor(): void {
  if (!monitorRunning) return;

  monitorRunning = false;
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  resetMonitorStats();
}

function startMonitor(): void {
  if (monitorRunning) return;

  monitorRunning = true;
  resetMonitorStats();
  rafId = window.requestAnimationFrame(monitorFrame);
}

function setAutoLite(active: boolean, now: number): void {
  autoLite = active;
  lowMs = 0;
  highMs = 0;

  if (active) {
    if (lastLiteExitAt > 0 && now - lastLiteExitAt < RELAPSE_WINDOW_MS) {
      recoveryConfirmMs = Math.min(HIGH_CONFIRM_MAX_MS, Math.max(HIGH_CONFIRM_MS, recoveryConfirmMs * 2));
    } else {
      recoveryConfirmMs = HIGH_CONFIRM_MS;
    }
  } else {
    lastLiteExitAt = now;
    cooldownUntil = now + COOLDOWN_MS;
  }

  publish();
}

function monitorFrame(now: number): void {
  if (!monitorRunning) return;

  rafId = window.requestAnimationFrame(monitorFrame);

  if (lastFrameTime === 0) {
    lastFrameTime = now;
    sampleStart = now;
    sampleFrames = 0;
    return;
  }

  lastFrameTime = now;
  sampleFrames += 1;

  const elapsed = now - sampleStart;
  if (elapsed < SAMPLE_MS) return;

  const fps = (sampleFrames * 1000) / elapsed;
  lastFps = fps;
  sampleStart = now;
  sampleFrames = 0;

  if (mode !== "auto") return;

  if (fps < LOW_FPS) {
    lowMs += elapsed;
    highMs = 0;
  } else if (fps >= HIGH_FPS) {
    highMs += elapsed;
    lowMs = 0;
  } else {
    lowMs = 0;
    highMs = 0;
  }

  if (!autoLite) {
    if (lowMs >= LOW_CONFIRM_MS && now >= cooldownUntil) {
      setAutoLite(true, now);
    }
  } else if (highMs >= recoveryConfirmMs) {
    setAutoLite(false, now);
  }
}

function isPageActive(): boolean {
  return !document.hidden && document.hasFocus();
}

function updateMonitor(): void {
  const shouldRun = initialized && loaded && mode === "auto" && isPageActive();

  if (shouldRun) {
    startMonitor();
  } else {
    stopMonitor();
  }
}

function applyModeValue(next: PerformanceModeSetting, markLoaded: boolean): void {
  let changed = false;

  if (next !== mode) {
    mode = next;
    autoLite = false;
    lastFps = null;
    lastLiteExitAt = 0;
    cooldownUntil = 0;
    recoveryConfirmMs = HIGH_CONFIRM_MS;
    changed = true;
  }

  if (markLoaded && !loaded) {
    loaded = true;
    changed = true;
  }

  if (changed) {
    publish();
    updateMonitor();
  }
}

export function ensurePerformanceLoaded(): Promise<void> {
  if (loadPromise) return loadPromise;

  const version = loadVersion;

  loadPromise = (async () => {
    let next: PerformanceModeSetting = "off";

    try {
      const saved = await window.yandexMusicMod.getStorageValue(PERFORMANCE_MODE_KEY);
      next = normalizePerformanceMode(saved);
    } catch (error) {
      console.error("[Performance] Failed to load mode:", error);
    }

    if (version === loadVersion) {
      mode = next;
      autoLite = false;
    }

    loaded = true;
    publish();
    updateMonitor();
  })();

  return loadPromise;
}

export function initPerformanceMode(): void {
  if (initialized) return;
  initialized = true;

  syncDocument();

  window.yandexMusicMod.onStorageChanged((key: string, value: unknown) => {
    if (key !== PERFORMANCE_MODE_KEY) return;

    loadVersion += 1;
    applyModeValue(normalizePerformanceMode(value), true);
  });

  document.addEventListener("visibilitychange", updateMonitor);
  window.addEventListener("focus", updateMonitor);
  window.addEventListener("blur", updateMonitor);

  updateMonitor();
  void ensurePerformanceLoaded();
}

export function getPerformanceState(): PerformanceState {
  return currentState;
}

export function getPerformanceMode(): PerformanceModeSetting {
  return mode;
}

export function isPerformanceLite(): boolean {
  return computeLite();
}

export function getLastMeasuredFps(): number | null {
  return lastFps;
}

export function subscribePerformanceState(listener: (state: PerformanceState) => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function setPerformanceMode(next: PerformanceModeSetting): void {
  const normalized = normalizePerformanceMode(next);

  loadVersion += 1;
  applyModeValue(normalized, true);

  try {
    window.yandexMusicMod.setStorageValue(PERFORMANCE_MODE_KEY, normalized);
  } catch (error) {
    console.error("[Performance] Failed to save mode:", error);
  }
}
