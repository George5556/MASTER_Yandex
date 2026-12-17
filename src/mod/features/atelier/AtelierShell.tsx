import { useEffect, useRef, useState } from "react";

import atelierSource from "./atelier.html?raw";
import { modCore, type AtelierTheme } from "~/mod/core";
import { getPerformanceSnapshot } from "~/mod/core/performance";
import { getTracksInfo } from "~/mod/features/utils/api";
import { getPlayerCoverUrl, getProgress, getTrackMeta } from "~/mod/features/utils/player";
import { searchProperty } from "~/mod/features/utils/react-fiber-search.js";

const ATELIER_HTML = atelierSource.replace(
  /<\/body>/i,
  `<script>
    window.addEventListener("keydown", function (event) {
      if (event.key === "F8") {
        event.preventDefault();
        window.parent.postMessage({ source: "vinyl-atelier", type: "exit" }, "*");
      }
    });
  </script></body>`,
);

interface PlayerStatePayload {
  connected: boolean;
  title: string;
  artist: string;
  album?: string;
  cover?: string | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
}

interface VibeTrackCache {
  title: string;
  artist: string;
  album: string;
  cover: string | null;
  durationMs: number;
}

interface IframeMessage {
  source?: string;
  type?: string;
  command?: string;
  value?: number;
  theme?: string;
  mode?: string;
  action?: string;
  url?: string;
  preset?: string;
  values?: number[];
}

const DESKTOP_PLAYER_SELECTOR = 'section[data-test-id="PLAYERBAR_DESKTOP"]';
const VIBE_PLAYER_SELECTOR = 'section[data-test-id="VIBE_PLAYERBAR"]';
const IFRAME_STYLE: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  width: "100vw",
  height: "100vh",
  border: 0,
  zIndex: 2147483000,
  background: "#17110d",
  colorScheme: "dark",
};

const vibeTrackCache = new Map<string, VibeTrackCache>();

function parseTimecode(value: string | null | undefined): number | null {
  if (!value) return null;
  const parts = value.trim().split(":").map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part))) return null;
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  return null;
}

function parseTimePair(text: string | null | undefined): { positionMs: number; durationMs: number } {
  const [left, right] = String(text ?? "").split("/");
  return {
    positionMs: Math.max(0, Math.round((parseTimecode(left) ?? 0) * 1000)),
    durationMs: Math.max(0, Math.round((parseTimecode(right) ?? 0) * 1000)),
  };
}

function activePlayerRoot(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(DESKTOP_PLAYER_SELECTOR) ??
    document.querySelector<HTMLElement>(VIBE_PLAYER_SELECTOR)
  );
}

function readVibeTrackId(root: HTMLElement): string | null {
  try {
    const props = searchProperty(root, "trackId") as { trackId?: unknown } | null;
    const trackId = props?.trackId;
    if (typeof trackId === "string" || typeof trackId === "number") return String(trackId);
  } catch {
    // у Vibe-плеера может не быть React-fiber в момент загрузки
  }
  return null;
}

function getVibeTrack(trackId: string): VibeTrackCache | null {
  return vibeTrackCache.get(trackId) ?? null;
}

async function resolveVibeTrack(trackId: string): Promise<VibeTrackCache | null> {
  const cached = getVibeTrack(trackId);
  if (cached) return cached;

  try {
    const result = await getTracksInfo([trackId]);
    if (result.isErr()) return null;
    const track = result.value[0] as Record<string, unknown> | undefined;
    if (!track) return null;

    const artists = Array.isArray(track.artists)
      ? track.artists
          .map((item) =>
            item && typeof item === "object" ? String((item as { name?: unknown }).name ?? "") : String(item ?? ""),
          )
          .filter(Boolean)
          .join(", ")
      : "";
    const albums = Array.isArray(track.albums) ? track.albums : [];
    const album =
      albums[0] && typeof albums[0] === "object" ? String((albums[0] as { title?: unknown }).title ?? "") : "";
    const coverUri = typeof track.coverUri === "string" ? track.coverUri : "";
    const cover = coverUri ? `https://${coverUri.replace("%%", "1000x1000")}` : null;
    const info: VibeTrackCache = {
      title: typeof track.title === "string" ? track.title : "",
      artist: artists,
      album,
      cover,
      durationMs: typeof track.durationMs === "number" ? track.durationMs : 0,
    };
    if (info.title) {
      vibeTrackCache.set(trackId, info);
      if (vibeTrackCache.size > 100) {
        const oldestKey = vibeTrackCache.keys().next().value;
        if (oldestKey) vibeTrackCache.delete(oldestKey);
      }
    }
    return info;
  } catch {
    return null;
  }
}

function readDesktopPlayerState(): PlayerStatePayload {
  const root = document.querySelector<HTMLElement>(DESKTOP_PLAYER_SELECTOR);
  const metaResult = getTrackMeta();
  let title = "";
  let artist = "";
  let album = "";
  let durationMs = 0;
  let cover: string | null = null;

  if (metaResult.isOk()) {
    const meta = metaResult.value;
    title = typeof meta.title === "string" ? meta.title : "";
    artist = Array.isArray(meta.artists)
      ? meta.artists
          .map((item: { name?: string }) => item.name)
          .filter(Boolean)
          .join(", ")
      : "";
    album = Array.isArray(meta.albums) && meta.albums[0]?.title ? String(meta.albums[0].title) : "";
    durationMs = typeof meta.durationMs === "number" ? meta.durationMs : 0;
    cover = getPlayerCoverUrl();
  } else {
    title = document.querySelector('[data-test-id="TRACK_TITLE"]')?.textContent?.trim() ?? "";
  }

  const progressResult = getProgress();
  let positionMs = 0;
  if (progressResult.isOk()) {
    const { position, duration } = progressResult.value;
    positionMs = Math.max(0, Math.round((Number(position) || 0) * 1000));
    if (!durationMs) durationMs = Math.max(0, Math.round((Number(duration) || 0) * 1000));
  } else {
    const start = parseTimecode(document.querySelector('[data-test-id="TIMECODE_TIME_START"]')?.textContent ?? null);
    const end = parseTimecode(document.querySelector('[data-test-id="TIMECODE_TIME_END"]')?.textContent ?? null);
    positionMs = Math.max(0, Math.round((start ?? 0) * 1000));
    if (!durationMs) durationMs = Math.max(0, Math.round((end ?? 0) * 1000));
  }

  const playing = !!root?.querySelector('button[data-test-id="PAUSE_BUTTON"]');
  const hasPlayButton = !!root?.querySelector('button[data-test-id="PLAY_BUTTON"]');
  const isPlayingState = playing || (!hasPlayButton && !!document.querySelector('button[data-test-id="PAUSE_BUTTON"]'));

  return {
    connected: !!title,
    title,
    artist,
    album,
    cover,
    isPlaying: isPlayingState,
    positionMs,
    durationMs,
  };
}

async function readPlayerState(): Promise<PlayerStatePayload> {
  const desktop = document.querySelector<HTMLElement>(DESKTOP_PLAYER_SELECTOR);
  if (desktop) return readDesktopPlayerState();

  const vibe = document.querySelector<HTMLElement>(VIBE_PLAYER_SELECTOR);
  if (!vibe) {
    return {
      connected: false,
      title: "",
      artist: "",
      album: "",
      cover: null,
      isPlaying: false,
      positionMs: 0,
      durationMs: 0,
    };
  }

  const trackId = readVibeTrackId(vibe);
  const meta = trackId ? getVibeTrack(trackId) ?? (await resolveVibeTrack(trackId)) : null;

  let title = meta?.title ?? "";
  let artist = meta?.artist ?? "";
  let album = meta?.album ?? "";
  let cover = meta?.cover ?? null;
  let durationMs = meta?.durationMs ?? 0;

  if (!title) {
    const domName = vibe.querySelector('[data-test-id="VIBE_PLAYERBAR_TRACK_NAME"]')?.textContent ?? "";
    const cleaned = domName.replace(/\s+/g, " ").trim();
    if (cleaned) {
      const [left, right] = cleaned.split(/\s+—\s+/);
      if (right) {
        artist = left?.trim() ?? "";
        title = right.trim();
      } else {
        title = cleaned;
      }
    }
  }

  const timeText = vibe.querySelector('[data-test-id="VIBE_PLAYERBAR_TIMECODE"]')?.textContent ?? "";
  const timing = parseTimePair(timeText);
  const positionMs = timing.positionMs;
  if (!durationMs) durationMs = timing.durationMs;

  const hasPause = !!vibe.querySelector('button[data-test-id="PAUSE_BUTTON"]');
  const hasPlay = !!vibe.querySelector('button[data-test-id="PLAY_BUTTON"]');

  return {
    connected: !!title,
    title,
    artist,
    album,
    cover,
    isPlaying: hasPause || (!hasPlay && !!document.querySelector('button[data-test-id="PAUSE_BUTTON"]')),
    positionMs,
    durationMs,
  };
}

function clickPlayerControl(selectors: string[]): boolean {
  const root = activePlayerRoot() ?? document;
  for (const selector of selectors) {
    const element = root.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(selector);
    if (element) {
      element.click();
      return true;
    }
  }
  return false;
}

function seekPlayer(seconds: number): void {
  const root = activePlayerRoot() ?? document;
  const slider =
    root.querySelector<HTMLInputElement>('[data-test-id="TIMECODE_SLIDER"]') ??
    document.querySelector<HTMLInputElement>('[data-test-id="TIMECODE_SLIDER"]');
  if (!slider) return;

  const max = Number(slider.max);
  const targetSeconds = Number.isFinite(max) && max > 0 ? Math.min(max, Math.max(0, seconds)) : Math.max(0, seconds);
  const value = Number.isFinite(max) && max > 0 ? targetSeconds : Math.max(0, seconds);

  try {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(slider, String(value));
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    slider.dispatchEvent(new Event("change", { bubbles: true }));
  } catch (error) {
    console.warn("[Atelier] Seek failed:", error);
  }
}

export function AtelierShell() {
  const [open, setOpen] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lastPlayerJsonRef = useRef("");
  const lastCoreJsonRef = useRef("");
  const pollingRef = useRef(false);

  useEffect(() => {
    modCore.features.run("atelier-shell", () => {
      modCore.features.mark("atelier-shell", "active");
    });
  }, []);

  // F8 / команды ядра управляют оболочкой.
  useEffect(() => {
    const offOpen = modCore.events.on("atelier:open", () => setOpen(true));
    const offClose = modCore.events.on("atelier:close", () => setOpen(false));
    const offToggle = modCore.events.on("atelier:toggle", () => setOpen((value) => !value));

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F8") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };

    const openHandler = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mod:open-atelier", openHandler);

    return () => {
      offOpen();
      offClose();
      offToggle();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mod:open-atelier", openHandler);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("mod-atelier-open", open);
    return () => document.documentElement.classList.remove("mod-atelier-open");
  }, [open]);

  // Пока открыта оболочка Atelier, скрываем старый интерфейс под ней от отрисовки,
  // чтобы не тратить GPU на фоновые анимации Яндекс Музыки. DOM и плеер продолжают работать.
  useEffect(() => {
    const style = document.createElement("style");
    style.id = "yandex-music-mod-atelier-isolation-style";
    style.textContent =
      "html.mod-atelier-open body > :not(#yandex-music-mod-sidebar):not(script):not(style):not(link) { visibility: hidden !important; }";
    document.head.appendChild(style);
    return () => style.remove();
  }, []);

  const postToIframe = (type: string, payload?: unknown) => {
    const target = iframeRef.current?.contentWindow;
    if (!target) return;
    target.postMessage({ source: "ym-mod-core", type, payload }, "*");
  };

  const pushCoreState = () => {
    const payload = modCore.getStatePayload();
    const json = JSON.stringify(payload);
    if (json === lastCoreJsonRef.current) return;
    lastCoreJsonRef.current = json;
    postToIframe("core:state", payload);
  };

  const pushPlayerState = async (force = false) => {
    if (pollingRef.current && !force) return;
    pollingRef.current = true;
    try {
      const payload = await readPlayerState();
      const json = JSON.stringify(payload);
      if (!force && json === lastPlayerJsonRef.current) return;
      lastPlayerJsonRef.current = json;
      postToIframe("player:state", payload);
    } finally {
      pollingRef.current = false;
    }
  };

  // Периодический опрос реального плеера и отправка состояния в iframe.
  useEffect(() => {
    if (!open) return;

    const pushAll = () => {
      pushCoreState();
      void pushPlayerState(true);
    };

    pushAll();
    const timer = window.setInterval(() => void pushPlayerState(), 500);

    const offTheme = modCore.events.on("theme:changed", pushCoreState);
    const offEq = modCore.events.on("eq:changed", pushCoreState);
    const offPerf = modCore.events.on("performance:changed", pushCoreState);
    const offDiag = modCore.events.on("diagnostics:ran", pushCoreState);
    const offBg = modCore.events.on("background:changed", pushCoreState);
    const offToast = modCore.events.on("toast", ({ text }: { text: string }) => postToIframe("toast", { text }));

    return () => {
      window.clearInterval(timer);
      offTheme();
      offEq();
      offPerf();
      offDiag();
      offBg();
      offToast();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Приём сообщений из iframe.
  useEffect(() => {
    if (!open) return;

    const applyBackgroundUrl = async (url: string, silent = false) => {
      const raw = url.trim();
      if (!raw) {
        postToIframe("background:result", { ok: false, error: "Вставьте ссылку на изображение или YouTube" });
        return;
      }

      const result = await window.yandexMusicMod.importBackgroundFromUrl(raw);
      if (result?.ok && result.dataUrl) {
        modCore.setBackgroundUrl(raw);
        postToIframe("background:result", {
          ok: true,
          dataUrl: result.dataUrl,
          name: result.name || "Медиафон",
        });
        if (!silent) postToIframe("toast", { text: "Фон сцены обновлён" });
      } else {
        postToIframe("background:result", {
          ok: false,
          error: result?.error || "Не удалось загрузить фон по ссылке",
        });
      }
    };

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as IframeMessage | null;
      if (!data || data.source !== "vinyl-atelier") return;

      switch (data.type) {
        case "ready":
        case "request-state": {
          lastCoreJsonRef.current = "";
          lastPlayerJsonRef.current = "";
          pushCoreState();
          void pushPlayerState(true);
          if (modCore.backgroundUrl) {
            void applyBackgroundUrl(modCore.backgroundUrl, true);
          }
          break;
        }
        case "exit": {
          setOpen(false);
          break;
        }
        case "player": {
          const command = data.command;
          if (command === "toggle") {
            clickPlayerControl(['button[data-test-id="PAUSE_BUTTON"]', 'button[data-test-id="PLAY_BUTTON"]']);
          } else if (command === "play") {
            clickPlayerControl(['button[data-test-id="PLAY_BUTTON"]']);
          } else if (command === "pause") {
            clickPlayerControl(['button[data-test-id="PAUSE_BUTTON"]']);
          } else if (command === "next") {
            clickPlayerControl(['button[data-test-id="NEXT_TRACK_BUTTON"]', '[aria-label="Следующий трек"]']);
          } else if (command === "prev") {
            clickPlayerControl(['button[data-test-id="PREVIOUS_TRACK_BUTTON"]', '[aria-label="Предыдущий трек"]']);
          } else if (command === "seek") {
            seekPlayer(Number(data.value) || 0);
          } else if (command === "mute") {
            clickPlayerControl(['button[data-test-id="TOGGLE_MUTE"]', 'button[data-test-id="CHANGE_VOLUME_BUTTON"]']);
          } else if (command === "volume") {
            const volume = Math.min(1, Math.max(0, Number(data.value) || 0));
            document.querySelectorAll<HTMLAudioElement>("audio").forEach((audio) => {
              audio.volume = volume;
              audio.muted = volume === 0;
            });
          }
          window.setTimeout(() => void pushPlayerState(true), 180);
          break;
        }
        case "theme": {
          if (data.theme) modCore.setTheme(data.theme as AtelierTheme);
          pushCoreState();
          break;
        }
        case "performance": {
          if (data.mode === "off" || data.mode === "auto" || data.mode === "on") {
            modCore.setPerformanceProfile(data.mode === "on" ? "eco" : data.mode === "auto" ? "balanced" : "ultra");
          }
          pushCoreState();
          break;
        }
        case "diagnostics": {
          if (data.action === "export") {
            modCore.exportDiagnostics();
          } else {
            void modCore.runDiagnostics().then((report) => {
              postToIframe("diagnostics:result", {
                ranAt: report.ranAt,
                ok: report.ok,
                checks: report.checks,
              });
              pushCoreState();
            });
          }
          break;
        }
        case "background": {
          void applyBackgroundUrl(String(data.url ?? ""));
          break;
        }
        case "eq": {
          modCore.setEq(String(data.preset ?? "custom"), Array.isArray(data.values) ? data.values : []);
          postToIframe("eq:saved", { preset: modCore.eq.preset, values: modCore.eq.values });
          pushCoreState();
          break;
        }
        default:
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Обновляем FPS в iframe раз в секунду.
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => {
      const perf = getPerformanceSnapshot();
      const payload = modCore.getStatePayload();
      payload.performance.fps = perf.fps;
      const json = JSON.stringify(payload);
      if (json !== lastCoreJsonRef.current) {
        lastCoreJsonRef.current = json;
        postToIframe("core:state", payload);
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  return (
    <iframe
      ref={iframeRef}
      title="Vinyl Atelier 6.0"
      srcDoc={ATELIER_HTML}
      style={IFRAME_STYLE}
      allow="autoplay; clipboard-write"
      onLoad={() => {
        lastCoreJsonRef.current = "";
        lastPlayerJsonRef.current = "";
        pushCoreState();
        void pushPlayerState(true);
        if (modCore.backgroundUrl) {
          const raw = modCore.backgroundUrl.trim();
          if (raw) {
            void window.yandexMusicMod.importBackgroundFromUrl(raw).then((result) => {
              if (result?.ok && result.dataUrl) {
                postToIframe("background:result", {
                  ok: true,
                  dataUrl: result.dataUrl,
                  name: result.name || "Медиафон",
                });
              }
            });
          }
        }
      }}
    />
  );
}
