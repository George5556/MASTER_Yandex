import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import * as Sentry from "@sentry/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import App from "./App.tsx";
import { AtelierShell } from "~/mod/features/atelier/AtelierShell";

Sentry.init({
  dsn: import.meta.env.VITE_PUBLIC_SENTRY_DSN!,
  // Setting this option to true will send default PII data to Sentry.
  // For example, automatic IP address collection on events
  sendDefaultPii: true,

  integrations: [Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] })],
  enableLogs: true,
  tracesSampleRate: 1.0,
  sampleRate: 1.0,
  tracePropagationTargets: [/^\//, /^https:\/\/api.music.yandex.net\//],

  beforeSend: (event, hint) => {
    // @ts-ignore
    if (!window.__yandexMusicModAnalyticsEnabled) return null;
    return event;
  },
});

Sentry.metrics.count("app_loaded", 1);

const queryClient = new QueryClient();

let modRoot: ReturnType<typeof createRoot> | null = null;
let modMountedAt = 0;

function disposeModUi() {
  if (modRoot) {
    const root = modRoot;
    modRoot = null;

    try {
      root.unmount();
    } catch {
      // root уже мог быть размонтирован
    }
  }

  document.getElementById("yandex-music-mod-sidebar")?.remove();
  document.querySelectorAll("#mod-sheet-container").forEach((node) => node.remove());
}

function mountModUi() {
  const existing = document.getElementById("yandex-music-mod-sidebar");
  const targetExists = !!document.querySelector('div[class*="NavbarDesktopUserWidget_userProfileContainer"]');
  const containerReady = !!document.getElementById("mod-sheet-container")?.isConnected;
  const mounted = existing?.dataset.modReady === "1";

  if (modRoot && existing) {
    // Если React уже смонтировался и кнопка в навбаре на месте — ничего не делаем.
    // Если навбар ещё не появился (например, экран входа), не пересоздаём root.
    if (mounted && (containerReady || !targetExists)) return;

    // Даём React время на первый коммит после создания root.
    if (Date.now() - modMountedAt < 2000) return;
  }

  disposeModUi();

  const sidebar = document.createElement("div");
  sidebar.id = "yandex-music-mod-sidebar";
  document.body.appendChild(sidebar);

  const root = createRoot(sidebar, {});
  modRoot = root;
  modMountedAt = Date.now();
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
        <AtelierShell />
      </QueryClientProvider>
    </StrictMode>,
  );
}

function startModUi() {
  mountModUi();

  // Гидратация приложения Яндекса может перерисовать body или помешать самому первому рендеру.
  // Поэтому несколько секунд проверяем, что React-меню мода действительно смонтировалось,
  // и при необходимости пересоздаём контейнер.
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    mountModUi();
    if (attempts >= 60) window.clearInterval(timer);
  }, 500);

  window.addEventListener(
    "load",
    () => {
      window.setTimeout(mountModUi, 0);
    },
    { once: true },
  );
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startModUi, { once: true });
} else {
  startModUi();
}
