import { useEffect } from "react";

export const VINYL_STORAGE_KEY = "vinyl/enabled";

const STYLE_ID = "yandex-music-mod-vinyl-style";
const ON_CLASS = "mod-vinyl-on";
const PAUSED_CLASS = "mod-vinyl-paused";

const PLAYER_BAR_SELECTOR = 'section[data-test-id="PLAYERBAR_DESKTOP"]';
const COVER_TEST_ID_SELECTOR = '[data-test-id="PLAYERBAR_DESKTOP_COVER_CONTAINER"]';
const PAUSE_BUTTON_SELECTOR = '[data-test-id="PAUSE_BUTTON"]';
const PLAY_BUTTON_SELECTOR = '[data-test-id="PLAY_BUTTON"]';

// Селектор обложки именно в нижнем плеер-баре. Запасной вариант по префиксу
// CSS-модуля нужен на случай смены data-test-id, хеш в конце класса не важен.
// :is() держит селектор единым, чтобы ::before/::after и > img применялись к обоим вариантам.
const COVER_SELECTOR = `html.${ON_CLASS} ${PLAYER_BAR_SELECTOR} :is(${COVER_TEST_ID_SELECTOR}, [class*="PlayerBarDesktop"][class*="_coverContainer__"])`;

const POLL_MS = 150;

// Размеры диска и позиция тонарма рассчитаны на квадрат 4rem (64px) из
// --player-cover-size, но проценты в геометрии адаптируются под другой размер.
const STYLE_TEXT = `
  html.${ON_CLASS} {
    --mod-vinyl-play-state: running;
    --mod-vinyl-arm-angle: 7deg;
  }

  html.${PAUSED_CLASS} {
    --mod-vinyl-play-state: paused;
    --mod-vinyl-arm-angle: -27deg;
  }

  html.${ON_CLASS}.mod-window-blurred {
    --mod-vinyl-play-state: paused;
  }

  @keyframes mod-vinyl-spin {
    from { transform: rotate(0deg) scale(var(--mod-vinyl-scale, 1)); }
    to { transform: rotate(360deg) scale(var(--mod-vinyl-scale, 1)); }
  }

  ${COVER_SELECTOR} {
    position: relative !important;
    display: block !important;
    width: var(--player-cover-size, 4rem) !important;
    height: var(--player-cover-size, 4rem) !important;
    flex-shrink: 0;
    border-radius: 50% !important;
    background: transparent !important;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45) !important;
    overflow: visible !important;
    isolation: isolate;
    z-index: 0;
    line-height: 0;
  }

  ${COVER_SELECTOR} > img {
    position: relative !important;
    z-index: 1;
    display: block !important;
    width: 100% !important;
    height: 100% !important;
    max-width: none !important;
    object-fit: cover !important;
    border-radius: 50% !important;
    background-color: #0a0a0e;
    --mod-vinyl-scale: 0.58;
    transform: rotate(0deg) scale(var(--mod-vinyl-scale, 0.58));
    transform-origin: 50% 50% !important;
    animation-name: mod-vinyl-spin !important;
    animation-duration: 2.2s !important;
    animation-timing-function: linear !important;
    animation-iteration-count: infinite !important;
    animation-play-state: var(--mod-vinyl-play-state, running) !important;
    will-change: transform;
  }

  ${COVER_SELECTOR}::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 2;
    border-radius: 50%;
    pointer-events: none;
    background:
      radial-gradient(circle at 50% 50%, #08080b 0 1.1px, #e6e8ef 1.3px 1.9px, #838995 2.1px 2.6px, transparent 2.8px),
      radial-gradient(circle closest-side at 50% 50%, transparent 0 57%, rgba(255, 255, 255, 0.12) 57.6% 58.4%, transparent 59%),
      conic-gradient(
        from 15deg at 50% 50%,
        rgba(255, 255, 255, 0) 0deg,
        rgba(255, 255, 255, 0.16) 34deg,
        rgba(255, 255, 255, 0) 72deg,
        rgba(255, 255, 255, 0) 126deg,
        rgba(255, 255, 255, 0.07) 150deg,
        rgba(255, 255, 255, 0) 178deg,
        rgba(255, 255, 255, 0) 214deg,
        rgba(255, 255, 255, 0.12) 242deg,
        rgba(255, 255, 255, 0) 276deg,
        rgba(255, 255, 255, 0) 360deg
      ),
      repeating-radial-gradient(circle closest-side at 50% 50%, rgba(255, 255, 255, 0.06) 0 1px, rgba(0, 0, 0, 0.36) 1px 2.2px),
      radial-gradient(circle closest-side at 50% 50%, #2b2b33 0%, #17171c 62%, #0a0a0e 100%);
    -webkit-mask-image: radial-gradient(circle closest-side at 50% 50%, #000 0 8.5%, transparent 9% 57.8%, #000 58.3% 100%);
    mask-image: radial-gradient(circle closest-side at 50% 50%, #000 0 8.5%, transparent 9% 57.8%, #000 58.3% 100%);
    transform: rotate(0deg);
    transform-origin: 50% 50%;
    animation-name: mod-vinyl-spin !important;
    animation-duration: 2.2s !important;
    animation-timing-function: linear !important;
    animation-iteration-count: infinite !important;
    animation-play-state: var(--mod-vinyl-play-state, running) !important;
    will-change: transform;
  }

  ${COVER_SELECTOR}::after {
    content: "";
    position: absolute;
    top: 2px;
    right: 9%;
    width: 8px;
    height: 38%;
    z-index: 3;
    pointer-events: none;
    transform-origin: 50% 4px;
    transform: rotate(var(--mod-vinyl-arm-angle, 7deg));
    background:
      radial-gradient(circle at 50% 4px, #0a0a0d 0 1px, #eef0f5 1.2px 2.2px, #8d93a0 2.5px 3.4px, rgba(0, 0, 0, 0.5) 3.6px 4px, transparent 4.2px) center top / 100% 100% no-repeat,
      linear-gradient(90deg, transparent 0 0.6px, #eef0f5 0.6px 3.9px, #a9aebb 3.9px 6.3px, #767c8a 6.3px 7.4px, transparent 7.4px) center bottom / 100% 9px no-repeat,
      linear-gradient(90deg, transparent 0 2.7px, #e2e5ec 2.7px 3.6px, #9297a3 3.6px 4.5px, #5c616d 4.5px 5.3px, transparent 5.3px) center top / 100% 100% no-repeat;
    filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.45));
    transition:
      transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
      filter 420ms ease;
    will-change: transform;
  }

  ${COVER_SELECTOR} [class*="FullscreenPlayerDesktopButton_root"] {
    z-index: 4;
    border-radius: 50% !important;
    background-color: transparent !important;
  }

  @media (prefers-reduced-motion: reduce) {
    ${COVER_SELECTOR} > img,
    ${COVER_SELECTOR}::before {
      animation-name: none !important;
    }

    ${COVER_SELECTOR}::after {
      transition: none !important;
    }
  }
`;

let enabled = true;
let userChangedSetting = false;
let sessions = 0;
let teardown: (() => void) | null = null;

function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = STYLE_TEXT;
  (document.head ?? document.documentElement).appendChild(style);
}

function readPausedFromAria(root: ParentNode): boolean | null {
  const buttons = Array.from(root.querySelectorAll<HTMLElement>("button[aria-label], [role='button'][aria-label]"));

  for (const button of buttons) {
    const label = (button.getAttribute("aria-label") ?? "").trim().toLowerCase();
    if (!label) continue;

    if (label === "пауза" || label === "pause") return false;
    if (label === "воспроизведение" || label === "воспроизвести" || label === "play" || label === "play track") {
      return true;
    }
  }

  return null;
}

// true — пауза, false — играет, null — состояние определить не удалось.
// Основной признак: в плеер-баре при воспроизведении есть PAUSE_BUTTON,
// а на паузе — PLAY_BUTTON. aria-label используется только как запасной путь.
// Кнопки ищем строго внутри плеер-бара: такие же data-test-id встречаются
// у кнопок воспроизведения в карточках и списках.
function detectPaused(): boolean | null {
  const bar = document.querySelector<HTMLElement>(PLAYER_BAR_SELECTOR);
  if (!bar) return null;

  if (bar.querySelector(PAUSE_BUTTON_SELECTOR)) return false;
  if (bar.querySelector(PLAY_BUTTON_SELECTOR)) return true;

  return readPausedFromAria(bar);
}

function syncPausedState(): void {
  if (!enabled) return;

  const html = document.documentElement;
  // Яндекс или наши же модули могут перезаписать className у <html>,
  // поэтому возвращаем ON_CLASS на каждом тике, а не только при старте.
  html.classList.add(ON_CLASS);

  const paused = detectPaused() ?? true;
  html.classList.toggle(PAUSED_CLASS, paused);
}

function applyEnabledState(): void {
  const html = document.documentElement;

  if (enabled) {
    ensureStyle();
    html.classList.add(ON_CLASS);
    syncPausedState();
    return;
  }

  html.classList.remove(ON_CLASS);
  html.classList.remove(PAUSED_CLASS);
}

function startSession(): () => void {
  let disposed = false;
  let offStorage: (() => void) | null = null;
  let timer: number | null = null;

  userChangedSetting = false;
  enabled = true;
  ensureStyle();
  applyEnabledState();

  const storage = window.yandexMusicMod;

  if (storage && typeof storage.getStorageValue === "function") {
    void Promise.resolve(storage.getStorageValue(VINYL_STORAGE_KEY))
      .then((value) => {
        if (disposed || userChangedSetting) return;
        enabled = value !== false;
        applyEnabledState();
      })
      .catch(() => {
        // Оставляем включённое по умолчанию состояние.
      });
  }

  if (storage && typeof storage.onStorageChanged === "function") {
    const result = storage.onStorageChanged((key: string, value: unknown) => {
      if (disposed || key !== VINYL_STORAGE_KEY) return;
      enabled = value !== false;
      applyEnabledState();
    }) as unknown;

    if (typeof result === "function") {
      offStorage = result as () => void;
    }
  }

  timer = window.setInterval(() => {
    if (!disposed) syncPausedState();
  }, POLL_MS);

  // Клик по play/pause меняет кнопку не мгновенно — проверяем ещё раз чуть позже,
  // чтобы не ждать следующего тика опроса.
  const scheduleSync = () => {
    if (disposed) return;

    window.setTimeout(() => {
      if (!disposed) syncPausedState();
    }, 60);
  };

  document.addEventListener("click", scheduleSync, true);
  document.addEventListener("keydown", scheduleSync, true);
  document.addEventListener("visibilitychange", scheduleSync);
  window.addEventListener("focus", scheduleSync);

  return () => {
    disposed = true;

    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }

    document.removeEventListener("click", scheduleSync, true);
    document.removeEventListener("keydown", scheduleSync, true);
    document.removeEventListener("visibilitychange", scheduleSync);
    window.removeEventListener("focus", scheduleSync);
    offStorage?.();

    userChangedSetting = false;
    const html = document.documentElement;
    html.classList.remove(ON_CLASS);
    html.classList.remove(PAUSED_CLASS);
  };
}

export function initVinylMode(): () => void {
  sessions += 1;

  if (!teardown) {
    teardown = startSession();
  }

  let released = false;

  return () => {
    if (released) return;
    released = true;
    sessions = Math.max(0, sessions - 1);

    if (sessions === 0) {
      teardown?.();
      teardown = null;
    }
  };
}

export function isVinylEnabled(): boolean {
  return enabled;
}

export function setVinylEnabled(value: boolean): void {
  const next = value !== false;
  userChangedSetting = true;
  enabled = next;
  applyEnabledState();

  try {
    window.yandexMusicMod?.setStorageValue?.(VINYL_STORAGE_KEY, next);
  } catch (error) {
    console.warn("[Vinyl] Failed to save setting:", error);
  }
}

export function toggleVinylEnabled(): boolean {
  const next = !enabled;
  setVinylEnabled(next);
  return next;
}

export function VinylMode(): null {
  useEffect(() => {
    const dispose = initVinylMode();
    return dispose;
  }, []);

  return null;
}
