import { CommandRegistry } from "./commands";
import { DiagnosticsService, type DiagnosticsReport } from "./diagnostics";
import { Emitter } from "./events";
import { FeatureRegistry, type FeatureRecord } from "./features";
import {
  getPerformanceSnapshot,
  initCorePerformance,
  PERFORMANCE_PROFILE_LABELS,
  setPerformanceProfile,
  subscribePerformance,
  type PerformanceProfile,
  type PerformanceSnapshot,
} from "./performance";
import { CoreStorage } from "./storage";

export type AtelierTheme = "espresso" | "terracotta" | "forest";

export interface EqState {
  preset: string;
  values: number[];
}

export interface CoreStatePayload {
  version: string;
  theme: AtelierTheme;
  performance: {
    mode: PerformanceSnapshot["mode"];
    profile: PerformanceProfile;
    lite: boolean;
    autoLite: boolean;
    loaded: boolean;
    fps: number | null;
  };
  eq: EqState;
  backgroundUrl: string;
  features: Array<Pick<FeatureRecord, "id" | "title" | "group" | "status" | "error">>;
}

export interface ModCoreEvents {
  "core:ready": { version: string };
  "theme:changed": AtelierTheme;
  "eq:changed": EqState;
  "background:changed": string;
  "performance:changed": PerformanceSnapshot;
  "features:changed": FeatureRecord[];
  "diagnostics:ran": DiagnosticsReport;
  "atelier:open": null;
  "atelier:close": null;
  "atelier:toggle": null;
  "toast": { text: string; kind?: "info" | "success" | "error" };
}

export const CORE_STORAGE_KEYS = {
  theme: "atelier/theme",
  eqPreset: "atelier/eqPreset",
  eqValues: "atelier/eqValues",
  backgroundUrl: "atelier/backgroundUrl",
  safeMode: "core/safeMode",
} as const;

export const ATELIER_THEMES: readonly AtelierTheme[] = ["espresso", "terracotta", "forest"];
export const DEFAULT_EQ: EqState = { preset: "warm", values: [2.5, 2, 1.5, 0.5, 0, 0.5, -1] };
const SAFE_MODE_MIRROR_KEY = "ym-mod-core-safe-mode";

const VERSION =
  (import.meta.env.VITE_MOD_VERSION as string | undefined) && import.meta.env.VITE_MOD_VERSION !== "dev"
    ? (import.meta.env.VITE_MOD_VERSION as string)
    : "6.0.0-beta.1";

const FEATURE_CATALOG = [
  { id: "core", title: "Ядро Mod 6", description: "Реестр функций, команды, настройки и диагностика", group: "core" as const },
  { id: "fetch-interceptor", title: "Перехват API", description: "Обработка запросов Яндекс Музыки", group: "core" as const },
  { id: "lyrics", title: "Тексты и караоке", description: "LRCLib, свои LRC и синхронный текст", group: "player" as const },
  { id: "backgrounds", title: "Фоны интерфейса", description: "Свои фоны, YouTube и медиаплощадки", group: "visual" as const },
  { id: "live-visuals", title: "Живые эффекты", description: "Аврора, обложка и текст на фоне", group: "visual" as const },
  { id: "vinyl", title: "Винил в плеере", description: "Крутящаяся пластинка и тонарм", group: "player" as const },
  { id: "cinema", title: "Кино-режим", description: "Полноэкранная сцена без интерфейса", group: "visual" as const },
  { id: "custom-themes", title: "Пользовательские темы", description: "Акцент, прозрачность, размытие и скругления", group: "visual" as const },
  { id: "font-changer", title: "Шрифты", description: "Terraria, Minecraft и JetBrains Mono", group: "visual" as const },
  { id: "scale-changer", title: "Масштаб интерфейса", description: "Масштабирование интерфейса приложения", group: "visual" as const },
  { id: "performance", title: "Режим производительности", description: "Профили Максимум / Баланс / Экономия", group: "core" as const },
  { id: "downloads", title: "Загрузки", description: "Очередь загрузок треков и метаданные", group: "library" as const },
  { id: "plus-unlocker", title: "Plus-возможности", description: "Обход рекламы и ограничений качества", group: "integration" as const },
  { id: "discord-rpc", title: "Discord RPC", description: "Статус прослушивания в Discord", group: "integration" as const },
  { id: "command-palette", title: "Командная палитра", description: "Быстрые команды по Ctrl+K", group: "ui" as const },
  { id: "seasonal", title: "Сезонные эффекты", description: "Частицы и праздничные темы", group: "visual" as const },
  { id: "experiments", title: "Эксперименты", description: "Управление экспериментальными флагами", group: "core" as const },
  { id: "auto-best-quality", title: "Авто-качество", description: "Максимальное качество по умолчанию", group: "player" as const },
  { id: "atelier-shell", title: "Vinyl Atelier Shell", description: "Новая оболочка интерфейса 6.0", group: "ui" as const, safeMode: true },
];

function normalizeTheme(value: unknown): AtelierTheme {
  return value === "terracotta" || value === "forest" || value === "espresso" ? value : "espresso";
}

function normalizeEqValues(value: unknown, fallback: number[]): number[] {
  if (!Array.isArray(value) || value.length === 0) return [...fallback];
  return value.map((item) => {
    const num = typeof item === "number" && Number.isFinite(item) ? item : 0;
    return Math.min(6, Math.max(-6, Math.round(num * 10) / 10));
  });
}

export class ModCore {
  readonly version = VERSION;
  readonly events = new Emitter<ModCoreEvents>();
  readonly storage = new CoreStorage();
  readonly features = new FeatureRegistry();
  readonly commands = new CommandRegistry();

  theme: AtelierTheme = "espresso";
  eq: EqState = { ...DEFAULT_EQ, values: [...DEFAULT_EQ.values] };
  backgroundUrl = "";

  private initialized = false;
  private safeMode = false;
  private lastDiagnostics: DiagnosticsReport | null = null;
  private diagnosticsService: DiagnosticsService;

  constructor() {
    this.diagnosticsService = new DiagnosticsService({
      version: this.version,
      features: this.features.snapshot(),
      storage: this.storage,
    });
  }

  bootstrap(): ModCore {
    if (this.initialized) return this;
    this.initialized = true;

    try {
      this.safeMode = localStorage.getItem(SAFE_MODE_MIRROR_KEY) === "1";
    } catch {
      this.safeMode = false;
    }

    this.storage.connect();

    this.features.register({
      id: "core",
      title: "Ядро Mod 6",
      description: "Реестр функций, команды, настройки и диагностика",
      group: "core",
      status: "active",
    });
    this.features.registerMany(
      FEATURE_CATALOG.filter((item) => item.id !== "core").map((item) => ({
        ...item,
        status: item.id === "atelier-shell" ? ("idle" as const) : ("active" as const),
      })),
    );
    this.features.mark("core", "active");
    this.features.mark("performance", "active");

    this.registerCommands();
    this.bindStorage();
    this.bindPerformance();

    if (this.safeMode) {
      document.documentElement.classList.add("mod-performance-lite");
    }

    void this.loadPersistedState();

    try {
      (window as unknown as { ymModCore?: ModCore }).ymModCore = this;
    } catch {
      // глобальная ссылка нужна только для отладки
    }

    this.events.emit("core:ready", { version: this.version });
    return this;
  }

  isSafeMode(): boolean {
    return this.safeMode;
  }

  setSafeMode(enabled: boolean): void {
    this.safeMode = enabled;
    try {
      if (enabled) localStorage.setItem(SAFE_MODE_MIRROR_KEY, "1");
      else localStorage.removeItem(SAFE_MODE_MIRROR_KEY);
    } catch {
      // localStorage может быть недоступен
    }
    document.documentElement.classList.toggle("mod-performance-lite", enabled);
    this.storage.set(CORE_STORAGE_KEYS.safeMode, enabled);
    this.events.emit("toast", {
      text: enabled ? "Безопасный режим включён" : "Безопасный режим выключен",
      kind: enabled ? "success" : "info",
    });
  }

  setTheme(theme: AtelierTheme): void {
    const normalized = normalizeTheme(theme);
    if (this.theme === normalized) return;
    this.theme = normalized;
    this.storage.set(CORE_STORAGE_KEYS.theme, normalized);
    document.documentElement.dataset.atelierTheme = normalized;
    this.events.emit("theme:changed", normalized);
  }

  cycleTheme(): AtelierTheme {
    const index = ATELIER_THEMES.indexOf(this.theme);
    const next = ATELIER_THEMES[(index + 1) % ATELIER_THEMES.length] ?? "espresso";
    this.setTheme(next);
    return next;
  }

  setEq(preset: string, values: number[]): EqState {
    const next: EqState = {
      preset: typeof preset === "string" && preset ? preset : "custom",
      values: normalizeEqValues(values, this.eq.values),
    };
    this.eq = next;
    this.storage.set(CORE_STORAGE_KEYS.eqPreset, next.preset);
    this.storage.set(CORE_STORAGE_KEYS.eqValues, next.values);
    this.events.emit("eq:changed", { ...next, values: [...next.values] });
    return next;
  }

  setBackgroundUrl(url: string): void {
    const next = url.trim();
    this.backgroundUrl = next;
    this.storage.set(CORE_STORAGE_KEYS.backgroundUrl, next);
    this.events.emit("background:changed", next);
  }

  setPerformanceProfile(profile: PerformanceProfile): void {
    setPerformanceProfile(profile);
    this.events.emit("performance:changed", getPerformanceSnapshot());
  }

  getStatePayload(): CoreStatePayload {
    const performance = getPerformanceSnapshot();
    return {
      version: this.version,
      theme: this.theme,
      performance: {
        mode: performance.mode,
        profile: performance.profile,
        lite: performance.lite,
        autoLite: performance.autoLite,
        loaded: performance.loaded,
        fps: performance.fps,
      },
      eq: { ...this.eq, values: [...this.eq.values] },
      backgroundUrl: this.backgroundUrl,
      features: this.features.snapshot().map(({ id, title, group, status, error }) => ({
        id,
        title,
        group,
        status,
        error,
      })),
    };
  }

  async runDiagnostics(): Promise<DiagnosticsReport> {
    const service = new DiagnosticsService({
      version: this.version,
      features: this.features.snapshot(),
      storage: this.storage,
    });
    const report = await service.run();
    this.diagnosticsService = service;
    this.lastDiagnostics = report;
    this.events.emit("diagnostics:ran", report);
    return report;
  }

  exportDiagnostics(): void {
    if (this.lastDiagnostics) {
      this.diagnosticsService.exportToFile(this.lastDiagnostics);
    } else {
      void this.runDiagnostics().then((report) => this.diagnosticsService.exportToFile(report));
    }
  }

  private async loadPersistedState(): Promise<void> {
    const [schemaVersion, theme, preset, values, backgroundUrl] = await Promise.all([
      this.storage.get<number>("core/schemaVersion", 0),
      this.storage.get<string>(CORE_STORAGE_KEYS.theme, "espresso"),
      this.storage.get<string>(CORE_STORAGE_KEYS.eqPreset, DEFAULT_EQ.preset),
      this.storage.get<number[]>(CORE_STORAGE_KEYS.eqValues, DEFAULT_EQ.values),
      this.storage.get<string>(CORE_STORAGE_KEYS.backgroundUrl, ""),
    ]);

    // Миграция настроек на схему ядра 6.0. Старые ключи мода не трогаем —
    // они продолжают работать в классическом интерфейсе.
    if (schemaVersion < 6) {
      this.storage.set("core/schemaVersion", 6);
      this.storage.set("core/migratedAt", Date.now());
    }

    this.theme = normalizeTheme(theme);
    this.eq = {
      preset: typeof preset === "string" && preset ? preset : DEFAULT_EQ.preset,
      values: normalizeEqValues(values, DEFAULT_EQ.values),
    };
    this.backgroundUrl = typeof backgroundUrl === "string" ? backgroundUrl : "";

    document.documentElement.dataset.atelierTheme = this.theme;
    this.events.emit("theme:changed", this.theme);
    this.events.emit("eq:changed", { ...this.eq, values: [...this.eq.values] });
    this.events.emit("background:changed", this.backgroundUrl);
  }

  private bindStorage(): void {
    this.storage.subscribeMany(
      [CORE_STORAGE_KEYS.theme, CORE_STORAGE_KEYS.eqPreset, CORE_STORAGE_KEYS.eqValues, CORE_STORAGE_KEYS.backgroundUrl],
      (key, value) => {
        if (key === CORE_STORAGE_KEYS.theme) {
          const next = normalizeTheme(value);
          if (this.theme !== next) {
            this.theme = next;
            document.documentElement.dataset.atelierTheme = next;
            this.events.emit("theme:changed", next);
          }
        } else if (key === CORE_STORAGE_KEYS.eqPreset) {
          const next = typeof value === "string" && value ? value : DEFAULT_EQ.preset;
          if (this.eq.preset !== next) {
            this.eq = { ...this.eq, preset: next };
            this.events.emit("eq:changed", { ...this.eq, values: [...this.eq.values] });
          }
        } else if (key === CORE_STORAGE_KEYS.eqValues) {
          const next = normalizeEqValues(value, this.eq.values);
          this.eq = { ...this.eq, values: next };
          this.events.emit("eq:changed", { ...this.eq, values: [...next] });
        } else if (key === CORE_STORAGE_KEYS.backgroundUrl) {
          const next = typeof value === "string" ? value : "";
          if (this.backgroundUrl !== next) {
            this.backgroundUrl = next;
            this.events.emit("background:changed", next);
          }
        }
      },
    );
  }

  private bindPerformance(): void {
    try {
      initCorePerformance();
    } catch (error) {
      console.error("[ModCore] Performance init failed:", error);
    }

    subscribePerformance((snapshot) => {
      this.events.emit("performance:changed", snapshot);
    });

    this.storage.subscribe("core/safeMode", (value) => {
      const enabled = value === true;
      if (this.safeMode !== enabled) this.setSafeMode(enabled);
    });
  }

  private registerCommands(): void {
    this.commands.register({
      id: "atelier.open",
      title: "Открыть Vinyl Atelier",
      description: "Оболочка интерфейса 6.0",
      category: "atelier",
      hotkey: "F8",
      run: () => this.events.emit("atelier:open", null),
    });
    this.commands.register({
      id: "atelier.close",
      title: "Закрыть Vinyl Atelier",
      description: "Вернуться к классическому интерфейсу",
      category: "atelier",
      hotkey: "F8",
      run: () => this.events.emit("atelier:close", null),
    });
    this.commands.register({
      id: "atelier.toggle",
      title: "Переключить Vinyl Atelier",
      category: "atelier",
      hotkey: "F8",
      run: () => this.events.emit("atelier:toggle", null),
    });
    this.commands.register({
      id: "theme.cycle",
      title: "Сменить тему Atelier",
      description: "Эспрессо → Терракота → Хвоя",
      category: "appearance",
      run: () => {
        this.cycleTheme();
      },
    });
    this.commands.register({
      id: "diagnostics.run",
      title: "Проверить состояние мода",
      category: "system",
      run: () => void this.runDiagnostics(),
    });
    this.commands.register({
      id: "diagnostics.export",
      title: "Экспортировать диагностику",
      category: "system",
      run: () => this.exportDiagnostics(),
    });
    this.commands.register({
      id: "safeMode.toggle",
      title: "Переключить безопасный режим",
      description: "Отключает тяжёлые фоны и живые эффекты",
      category: "system",
      run: () => this.setSafeMode(!this.safeMode),
    });

    for (const profile of Object.keys(PERFORMANCE_PROFILE_LABELS) as PerformanceProfile[]) {
      this.commands.register({
        id: `performance.${profile}`,
        title: `Профиль производительности: ${PERFORMANCE_PROFILE_LABELS[profile]}`,
        category: "system",
        run: () => this.setPerformanceProfile(profile),
      });
    }
  }
}

export const modCore = new ModCore();
export const bootstrapCore = (): ModCore => modCore.bootstrap();
export { getPerformanceSnapshot };
