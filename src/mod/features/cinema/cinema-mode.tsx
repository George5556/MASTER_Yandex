import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export const CINEMA_MODE_CLASS = "mod-cinema";
export const CINEMA_STYLE_ID = "yandex-music-mod-cinema-style";
export const CINEMA_HINT_ID = "yandex-music-mod-cinema-hint";
export const CINEMA_COMMAND_ID = "cinema";

const MOD_COMMAND_EVENT = "mod:command";
const HINT_DURATION_MS = 4000;

// В кино-режиме весь интерфейс приложения скрывается через visibility, а не
// display: так не ломается раскладка и остаётся возможность показать
// фиксированные слои-исключения (частицы, подсказку, палитру команд).
const CINEMA_STYLES = `
  html.${CINEMA_MODE_CLASS},
  html.${CINEMA_MODE_CLASS} body {
    overflow: hidden !important;
  }

  /* Единственное правило, скрывающее интерфейс: не зависит от хешированных
     классов Яндекса, поэтому не пропустит новые шапки, баннеры и модалки. */
  html.${CINEMA_MODE_CLASS} body * {
    visibility: hidden !important;
  }

  /* Оставляем фоновые слои мода, текст на фоне, частицы и технические оверлеи. */
  html.${CINEMA_MODE_CLASS} #yandex-music-mod-background,
  html.${CINEMA_MODE_CLASS} #yandex-music-mod-background *,
  html.${CINEMA_MODE_CLASS} [id^="yandex-music-mod-background-cover"],
  html.${CINEMA_MODE_CLASS} [id^="yandex-music-mod-background-cover"] *,
  html.${CINEMA_MODE_CLASS} #yandex-music-mod-background-dim,
  html.${CINEMA_MODE_CLASS} #yandex-music-mod-lyric,
  html.${CINEMA_MODE_CLASS} #yandex-music-mod-lyric *,
  html.${CINEMA_MODE_CLASS} canvas[data-testid="SnowfallCanvas"],
  html.${CINEMA_MODE_CLASS} .maple-eggs-overlay,
  html.${CINEMA_MODE_CLASS} .maple-eggs-overlay *,
  html.${CINEMA_MODE_CLASS} .mod-cp-overlay,
  html.${CINEMA_MODE_CLASS} .mod-cp-overlay *,
  html.${CINEMA_MODE_CLASS} #${CINEMA_HINT_ID},
  html.${CINEMA_MODE_CLASS} #${CINEMA_HINT_ID} * {
    visibility: visible !important;
  }

  #${CINEMA_HINT_ID} {
    position: fixed;
    left: 50%;
    bottom: 2rem;
    z-index: 100001;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.45rem 0.85rem;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 999px;
    background: rgba(14, 14, 20, 0.58);
    color: rgba(255, 255, 255, 0.92);
    font-family: "Yandex Sans Display", "YS Text", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.2;
    white-space: nowrap;
    pointer-events: none;
    transform: translateX(-50%);
    box-shadow: 0 12px 32px -14px rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(14px) saturate(1.2);
    -webkit-backdrop-filter: blur(14px) saturate(1.2);
    opacity: 0;
    transition: opacity 450ms ease;
  }

  #${CINEMA_HINT_ID}[data-visible="true"] {
    opacity: 1;
  }

  #${CINEMA_HINT_ID} kbd {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 1.5rem;
    height: 1.25rem;
    padding: 0 0.35rem;
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 0.35rem;
    background: rgba(255, 255, 255, 0.08);
    font-family: inherit;
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  @media (prefers-reduced-motion: reduce) {
    #${CINEMA_HINT_ID} {
      transition: none;
    }
  }
`;

type CinemaListener = (active: boolean) => void;

let active = false;
let hotkeyUsers = 0;

const listeners = new Set<CinemaListener>();

function ensureStyle(): void {
  if (typeof document === "undefined") return;

  let style = document.getElementById(CINEMA_STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = CINEMA_STYLE_ID;
    document.head.appendChild(style);
  }

  if (style.textContent !== CINEMA_STYLES) {
    style.textContent = CINEMA_STYLES;
  }
}

function syncDocument(): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;

  if (active) {
    ensureStyle();
    root.classList.add(CINEMA_MODE_CLASS);
    return;
  }

  root.classList.remove(CINEMA_MODE_CLASS);
  document.getElementById(CINEMA_STYLE_ID)?.remove();
}

function publish(): void {
  for (const listener of Array.from(listeners)) {
    try {
      listener(active);
    } catch (error) {
      console.error("[CinemaMode] Listener failed:", error);
    }
  }
}

export function isCinemaMode(): boolean {
  return active;
}

export function subscribeCinemaMode(listener: CinemaListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function setCinemaMode(enabled: boolean): boolean {
  const next = Boolean(enabled);
  const changed = next !== active;

  active = next;
  syncDocument();

  if (changed) publish();
  return active;
}

export function toggleCinemaMode(force?: boolean): boolean {
  return setCinemaMode(typeof force === "boolean" ? force : !active);
}

function isCommandPaletteOpen(): boolean {
  return typeof document !== "undefined" && document.querySelector(".mod-cp-overlay") !== null;
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.isComposing) return;

  const isF10 = event.key === "F10" || event.code === "F10";

  // F10 переключает режим в обе стороны; Ctrl+Cmd/Alt не перехватываем,
  // чтобы не мешать системным сочетаниям и Ctrl+K палитры команд.
  if (isF10 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    event.stopPropagation();

    if (!event.repeat) toggleCinemaMode();
    return;
  }

  if (!active) return;

  const isEscape = event.key === "Escape" || event.key === "Esc";
  if (!isEscape) return;

  // Если поверх кино-режима открыта палитра команд, Esc должен закрыть её.
  if (isCommandPaletteOpen()) return;

  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();

  if (!event.repeat) setCinemaMode(false);
}

function handleModCommand(event: Event): void {
  const detail = (event as CustomEvent<{ id?: string } | null | undefined>).detail;
  if (!detail || detail.id !== CINEMA_COMMAND_ID) return;

  toggleCinemaMode();
}

/** Включает глобальные горячие клавиши и обработку команды палитры (`cinema`). */
export function initCinemaMode(): () => void {
  if (typeof window === "undefined") return () => {};

  hotkeyUsers += 1;
  if (hotkeyUsers === 1) {
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener(MOD_COMMAND_EVENT, handleModCommand);
  }

  let disposed = false;

  return () => {
    if (disposed) return;
    disposed = true;

    hotkeyUsers -= 1;
    if (hotkeyUsers > 0) return;

    window.removeEventListener("keydown", handleKeyDown, true);
    window.removeEventListener(MOD_COMMAND_EVENT, handleModCommand);
  };
}

export function CinemaMode() {
  const [isActive, setIsActive] = useState(() => isCinemaMode());
  const [hintVisible, setHintVisible] = useState(false);

  useEffect(() => {
    const sync = () => setIsActive(isCinemaMode());

    sync();
    const unsubscribe = subscribeCinemaMode(sync);
    const disposeHotkeys = initCinemaMode();

    return () => {
      unsubscribe();
      disposeHotkeys();
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      setHintVisible(false);
      return;
    }

    setHintVisible(true);
    const timer = window.setTimeout(() => setHintVisible(false), HINT_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [isActive]);

  if (!isActive || typeof document === "undefined") return null;

  return createPortal(
    <div id={CINEMA_HINT_ID} role="status" aria-live="polite" data-visible={hintVisible ? "true" : "false"}>
      <kbd>Esc</kbd>
      <span>— выйти</span>
    </div>,
    document.body,
  );
}
