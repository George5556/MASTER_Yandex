import type { FeatureRecord } from "./features";
import { getPerformanceSnapshot } from "./performance";

export type DiagnosticStatus = "ok" | "warn" | "error";

export interface DiagnosticCheck {
  id: string;
  label: string;
  status: DiagnosticStatus;
  detail: string;
}

export interface DiagnosticsReport {
  ranAt: number;
  ok: boolean;
  version: string;
  appVersion: string;
  checks: DiagnosticCheck[];
  features: FeatureRecord[];
  performance: ReturnType<typeof getPerformanceSnapshot>;
  memory?: { usedMB: number; limitMB: number } | null;
}

export interface DiagnosticsContext {
  version: string;
  features: FeatureRecord[];
  storage: {
    get<T>(key: string, fallback: T): Promise<T>;
  };
}

function memorySnapshot(): DiagnosticsReport["memory"] {
  const perf = performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } };
  if (!perf.memory) return null;

  return {
    usedMB: Math.round(perf.memory.usedJSHeapSize / 1024 / 1024),
    limitMB: Math.round(perf.memory.jsHeapSizeLimit / 1024 / 1024),
  };
}

export class DiagnosticsService {
  constructor(private readonly context: DiagnosticsContext) {}

  async run(): Promise<DiagnosticsReport> {
    const checks: DiagnosticCheck[] = [];

    checks.push({
      id: "bridge",
      label: "IPC-мост мода",
      status: typeof window.yandexMusicMod?.getStorageValue === "function" ? "ok" : "error",
      detail:
        typeof window.yandexMusicMod?.getStorageValue === "function"
          ? "Хранилище и IPC доступны"
          : "window.yandexMusicMod не найден",
    });

    let storageOk = false;
    try {
      await this.context.storage.get("core/healthcheck", 0);
      storageOk = true;
    } catch {
      storageOk = false;
    }
    checks.push({
      id: "storage",
      label: "Хранилище настроек",
      status: storageOk ? "ok" : "error",
      detail: storageOk ? "Чтение и запись работают" : "Не удалось прочитать настройки",
    });

    const player = document.querySelector('section[data-test-id="PLAYERBAR_DESKTOP"], section[data-test-id="VIBE_PLAYERBAR"]');
    const hasPlayButton = !!document.querySelector('button[data-test-id="PLAY_BUTTON"], button[data-test-id="PAUSE_BUTTON"]');
    checks.push({
      id: "player",
      label: "Плеер Яндекс Музыки",
      status: player && hasPlayButton ? "ok" : "warn",
      detail: player
        ? hasPlayButton
          ? "Плеер найден, управление доступно"
          : "Плеер найден, но кнопки управления ещё не готовы"
        : "Плеер пока не найден в DOM",
    });

    const performanceSnapshot = getPerformanceSnapshot();
    checks.push({
      id: "performance",
      label: "Производительность",
      status: performanceSnapshot.lite ? "warn" : "ok",
      detail: `Режим: ${performanceSnapshot.mode}${performanceSnapshot.lite ? " (облегчённый)" : ""}, FPS: ${
        performanceSnapshot.fps === null ? "—" : Math.round(performanceSnapshot.fps)
      }`,
    });

    const errorFeatures = this.context.features.filter((feature) => feature.status === "error");
    checks.push({
      id: "features",
      label: "Функции мода",
      status: errorFeatures.length > 0 ? "error" : "ok",
      detail:
        errorFeatures.length > 0
          ? `Ошибки: ${errorFeatures.map((feature) => feature.title).join(", ")}`
          : `Активно: ${this.context.features.filter((feature) => feature.status === "active").length} из ${
              this.context.features.length
            }`,
    });

    const memory = memorySnapshot();
    if (memory) {
      checks.push({
        id: "memory",
        label: "Память renderer",
        status: memory.usedMB > memory.limitMB * 0.8 ? "warn" : "ok",
        detail: `${memory.usedMB} МБ из ${memory.limitMB} МБ`,
      });
    }

    return {
      ranAt: Date.now(),
      ok: checks.every((check) => check.status !== "error"),
      version: this.context.version,
      appVersion: typeof window.VERSION === "string" ? window.VERSION : "—",
      checks,
      features: this.context.features,
      performance: performanceSnapshot,
      memory,
    };
  }

  exportToFile(report: DiagnosticsReport): void {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `yandex-music-mod-${this.context.version}-diagnostics.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
