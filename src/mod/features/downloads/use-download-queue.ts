import { useSyncExternalStore } from "react";

import { downloadQueue } from "./queue";

export function useDownloadQueue() {
  return useSyncExternalStore(downloadQueue.subscribe, downloadQueue.getSnapshot, downloadQueue.getSnapshot);
}
