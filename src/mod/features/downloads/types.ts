import type { QualityEnum } from "~/mod/features/utils/api";

export type DownloadItemStatus = "queued" | "downloading" | "done" | "error";

export interface DownloadQueueItem {
  id: string;
  trackId: string;
  trackMeta: any;
  title: string;
  artists: string;
  quality: QualityEnum;
  folderPath: string;
  status: DownloadItemStatus;
  error?: string;
  addedAt: number;
}

export interface DownloadQueueInput {
  trackId: string;
  trackMeta: any;
  title?: string;
  artists?: string;
  quality: QualityEnum;
  folderPath: string;
}

export interface DownloadQueueSnapshot {
  items: DownloadQueueItem[];
  isProcessing: boolean;
  stopRequested: boolean;
}

export interface DownloadQueueStats {
  total: number;
  done: number;
  error: number;
  queued: number;
  downloading: number;
  finished: number;
  percent: number;
}

export interface EnqueueResult {
  added: number;
  skipped: number;
}
