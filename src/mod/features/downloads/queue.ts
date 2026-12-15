import * as Sentry from "@sentry/react";

import { getTrackUrl } from "~/mod/features/utils/api";

import type {
  DownloadItemStatus,
  DownloadQueueInput,
  DownloadQueueItem,
  DownloadQueueSnapshot,
  DownloadQueueStats,
  EnqueueResult,
} from "./types";
import { getTrackArtists, getTrackTitle, isTrackAvailable } from "./track-meta";

const TRACK_DELAY_MS = 300;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isActiveStatus(status: DownloadItemStatus): boolean {
  return status === "queued" || status === "downloading";
}

let itemCounter = 0;

function createItemId(): string {
  itemCounter += 1;
  return `download-${Date.now()}-${itemCounter}`;
}

export function getQueueStats(items: DownloadQueueItem[]): DownloadQueueStats {
  let done = 0;
  let error = 0;
  let queued = 0;
  let downloading = 0;

  for (const item of items) {
    if (item.status === "done") done += 1;
    else if (item.status === "error") error += 1;
    else if (item.status === "queued") queued += 1;
    else if (item.status === "downloading") downloading += 1;
  }

  const total = items.length;
  const finished = done + error;

  return {
    total,
    done,
    error,
    queued,
    downloading,
    finished,
    percent: total === 0 ? 0 : Math.round((finished / total) * 100),
  };
}

export class DownloadQueueStore {
  private items: DownloadQueueItem[] = [];
  private isProcessing = false;
  private stopRequested = false;
  private listeners = new Set<() => void>();
  private snapshot: DownloadQueueSnapshot = {
    items: [],
    isProcessing: false,
    stopRequested: false,
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): DownloadQueueSnapshot => this.snapshot;

  private emit(): void {
    this.snapshot = {
      items: this.items,
      isProcessing: this.isProcessing,
      stopRequested: this.stopRequested,
    };
    this.listeners.forEach((listener) => listener());
  }

  private patchItem(id: string, patch: Partial<Pick<DownloadQueueItem, "status" | "error">>): void {
    this.items = this.items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    this.emit();
  }

  enqueue(inputs: DownloadQueueInput[]): EnqueueResult {
    const activeTrackIds = new Set(
      this.items.filter((item) => isActiveStatus(item.status)).map((item) => item.trackId),
    );
    const newItems: DownloadQueueItem[] = [];
    let skipped = 0;

    for (const input of inputs) {
      const trackId = input?.trackId != null ? String(input.trackId).trim() : "";
      if (!trackId || !input?.trackMeta || activeTrackIds.has(trackId)) {
        skipped += 1;
        continue;
      }

      activeTrackIds.add(trackId);
      newItems.push({
        id: createItemId(),
        trackId,
        trackMeta: input.trackMeta,
        title: input.title?.trim() || getTrackTitle(input.trackMeta),
        artists: input.artists?.trim() || getTrackArtists(input.trackMeta),
        quality: input.quality,
        folderPath: input.folderPath ?? "",
        status: "queued",
        addedAt: Date.now(),
      });
    }

    if (newItems.length > 0) {
      this.items = [...this.items, ...newItems];
      this.emit();
      this.startProcessing();
    }

    return { added: newItems.length, skipped };
  }

  resume(): void {
    if (this.isProcessing) return;
    this.startProcessing();
  }

  requestStop(): void {
    if (!this.isProcessing || this.stopRequested) return;
    this.stopRequested = true;
    this.emit();
  }

  retryItem(id: string): boolean {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item || (item.status !== "error" && item.status !== "done")) return false;

    this.patchItem(id, { status: "queued", error: undefined });
    if (!this.isProcessing) this.startProcessing();
    return true;
  }

  removeItem(id: string): boolean {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item || item.status === "downloading") return false;

    const nextItems = this.items.filter((candidate) => candidate.id !== id);
    if (nextItems.length === this.items.length) return false;

    this.items = nextItems;
    this.emit();
    return true;
  }

  clearCompleted(): number {
    return this.removeByStatuses(["done"]);
  }

  clearFailed(): number {
    return this.removeByStatuses(["error"]);
  }

  private removeByStatuses(statuses: DownloadItemStatus[]): number {
    const nextItems = this.items.filter((item) => !statuses.includes(item.status));
    const removed = this.items.length - nextItems.length;
    if (removed === 0) return 0;

    this.items = nextItems;
    this.emit();
    return removed;
  }

  private startProcessing(): void {
    if (this.isProcessing) return;
    if (!this.items.some((item) => item.status === "queued")) return;

    this.isProcessing = true;
    this.stopRequested = false;
    this.emit();

    void (async () => {
      try {
        while (!this.stopRequested) {
          const nextItem = this.items.find((item) => item.status === "queued");
          if (!nextItem) break;

          await this.processItem(nextItem.id);
          if (this.stopRequested) break;

          if (this.items.some((item) => item.status === "queued")) {
            await delay(TRACK_DELAY_MS);
          }
        }
      } finally {
        this.isProcessing = false;
        this.stopRequested = false;
        this.emit();
      }
    })();
  }

  private async processItem(itemId: string): Promise<void> {
    const item = this.items.find((candidate) => candidate.id === itemId);
    if (!item || item.status !== "queued") return;

    this.patchItem(itemId, { status: "downloading", error: undefined });

    try {
      if (!isTrackAvailable(item.trackMeta)) {
        this.patchItem(itemId, { status: "error", error: "Трек недоступен" });
        return;
      }

      const downloadInfo = await getTrackUrl(item.trackId, item.quality);
      if (downloadInfo.isErr()) {
        this.patchItem(itemId, {
          status: "error",
          error: `Не удалось получить ссылку для загрузки: ${downloadInfo.error}`,
        });
        return;
      }

      const downloadResult = await window.yandexMusicMod.downloadTrack(
        downloadInfo.value,
        item.trackMeta,
        item.folderPath || "",
      );

      if (!downloadResult || downloadResult.error || downloadResult.ok === false) {
        const message =
          typeof downloadResult?.error === "string" && downloadResult.error
            ? downloadResult.error
            : "Не удалось скачать трек";
        this.patchItem(itemId, { status: "error", error: message });
        return;
      }

      Sentry.metrics.count("tracks_downloaded", 1);
      this.patchItem(itemId, { status: "done", error: undefined });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.patchItem(itemId, { status: "error", error: message || "Не удалось скачать трек" });
    }
  }
}

export const downloadQueue = new DownloadQueueStore();
