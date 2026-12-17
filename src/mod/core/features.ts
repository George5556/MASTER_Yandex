export type FeatureGroup = "core" | "player" | "visual" | "library" | "integration" | "ui";
export type FeatureStatus = "active" | "idle" | "disabled" | "error" | "lite";

export interface FeatureDefinition {
  id: string;
  title: string;
  description: string;
  group: FeatureGroup;
  /** Если функция ещё не запускалась или запускается извне. */
  status?: FeatureStatus;
  safeMode?: boolean;
}

export interface FeatureRecord extends FeatureDefinition {
  status: FeatureStatus;
  error?: string;
  startedAt?: number;
  durationMs?: number;
}

/**
 * Реестр функций мода: единая точка правды для диагностики, Mod Hub и безопасного запуска.
 * Любая инициализация оборачивается в run(): ошибка одной функции не роняет остальные.
 */
export class FeatureRegistry {
  private records = new Map<string, FeatureRecord>();

  register(definition: FeatureDefinition): void {
    if (this.records.has(definition.id)) return;
    this.records.set(definition.id, {
      ...definition,
      status: definition.status ?? "idle",
    });
  }

  registerMany(definitions: FeatureDefinition[]): void {
    definitions.forEach((definition) => this.register(definition));
  }

  mark(id: string, status: FeatureStatus, error?: string): void {
    const record = this.records.get(id);
    if (!record) return;
    record.status = status;
    record.error = error;
  }

  run(id: string, init: () => void | Promise<void>): { ok: boolean; error?: string } {
    const record = this.records.get(id);
    const startedAt = performance.now();

    try {
      const result = init();
      if (result && typeof (result as Promise<void>).then === "function") {
        void (result as Promise<void>).then(
          () => this.finish(id, startedAt),
          (error) => this.fail(id, startedAt, error),
        );
        if (record) {
          record.status = "active";
          record.startedAt = Date.now();
          record.error = undefined;
        }
        return { ok: true };
      }

      this.finish(id, startedAt);
      return { ok: true };
    } catch (error) {
      return this.fail(id, startedAt, error);
    }
  }

  snapshot(): FeatureRecord[] {
    return Array.from(this.records.values()).map((record) => ({ ...record }));
  }

  getErrorCount(): number {
    let count = 0;
    for (const record of this.records.values()) {
      if (record.status === "error") count += 1;
    }
    return count;
  }

  private finish(id: string, startedAt: number): void {
    const record = this.records.get(id);
    if (!record) return;
    record.status = "active";
    record.startedAt ??= Date.now();
    record.durationMs = Math.round((performance.now() - startedAt) * 100) / 100;
    record.error = undefined;
  }

  private fail(id: string, startedAt: number, error: unknown): { ok: false; error: string } {
    const message = error instanceof Error ? error.message : String(error);
    const record = this.records.get(id);
    if (record) {
      record.status = "error";
      record.startedAt ??= Date.now();
      record.durationMs = Math.round((performance.now() - startedAt) * 100) / 100;
      record.error = message;
    }
    console.error(`[ModCore] Feature "${id}" failed:`, error);
    return { ok: false, error: message };
  }
}
