import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { getTrackMeta } from "~/mod/features/utils/player";
import {
  getAlbumTracks,
  getArtistTracks,
  getPlaylistTracks,
  getTracksInfo,
  QualityEnum,
} from "~/mod/features/utils/api";
import { downloadQueue, getQueueStats } from "~/mod/features/downloads/queue";
import { formatTrackLabel, isTrackAvailable } from "~/mod/features/downloads/track-meta";
import type { DownloadItemStatus } from "~/mod/features/downloads/types";
import { useDownloadQueue } from "~/mod/features/downloads/use-download-queue";

import { ExpandableCard } from "@ui/components/ui/expandable-card";
import { Button } from "@ui/components/ui/button";
import { Progress } from "@ui/components/ui/progress";
import { toast } from "sonner";
import { Alert } from "@ui/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui/components/ui/select";
import { Input } from "@ui/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui/components/ui/tooltip";
import { cn } from "@ui/lib/utils";

import {
  CircleAlert,
  CircleCheck,
  Clock,
  Download,
  Folder,
  FolderOpen,
  Info,
  LoaderCircle,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from "lucide-react";

enum pageTypeEnum {
  OTHER,
  ARTIST,
  PLAYLIST,
  ALBUM,
}

const qualityLabels: Record<QualityEnum, string> = {
  [QualityEnum.LOSSLESS]: "Максимальное",
  [QualityEnum.NQ]: "Среднее",
  [QualityEnum.LQ]: "Низкое",
};

const TRACK_INFO_CHUNK_SIZE = 50;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function QueueStatusIcon({ status }: { status: DownloadItemStatus }) {
  if (status === "downloading") {
    return <LoaderCircle className="h-4 w-4 animate-spin text-primary" />;
  }
  if (status === "done") {
    return <CircleCheck className="h-4 w-4 text-emerald-500" />;
  }
  if (status === "error") {
    return <CircleAlert className="h-4 w-4 text-destructive" />;
  }
  return <Clock className="h-4 w-4 text-muted-foreground" />;
}

function getItemStatusText(status: DownloadItemStatus, error?: string): string {
  switch (status) {
    case "downloading":
      return "Скачивается…";
    case "done":
      return "Готово";
    case "error":
      return error ? `Ошибка: ${error}` : "Ошибка";
    default:
      return "В очереди";
  }
}

export function Downloader() {
  const [downloadType, setDownloadType] = useState(pageTypeEnum.OTHER);
  const [downloadQuality, setDownloadQuality] = useState(QualityEnum.LOSSLESS);
  const [downloadFolderPath, setDownloadFolderPath] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [prepareProgress, setPrepareProgress] = useState(0);
  const [prepareStatusText, setPrepareStatusText] = useState("");

  const { items, isProcessing, stopRequested } = useDownloadQueue();
  const stats = useMemo(() => getQueueStats(items), [items]);

  // Load saved download folder path on component mount
  useEffect(() => {
    const loadDownloadPath = async () => {
      try {
        const savedPath = await window.yandexMusicMod.getStorageValue("downloadFolderPath");
        if (savedPath) {
          setDownloadFolderPath(savedPath);
        }
      } catch (error) {
        console.warn("Failed to load download folder path:", error);
      }
    };
    loadDownloadPath();
  }, []);

  // Save download folder path when it changes
  const saveDownloadPath = async (path: string | null) => {
    try {
      await window.yandexMusicMod.setStorageValue("downloadFolderPath", path);
      setDownloadFolderPath(path);
    } catch (error) {
      console.error("Failed to save download folder path:", error);
      toast.error("Не удалось сохранить путь к папке");
    }
  };

  // Handle folder selection
  const handleSelectFolder = async () => {
    try {
      const result = await window.yandexMusicMod.selectDownloadFolder();
      if (result.success && result.path) {
        await saveDownloadPath(result.path);
        toast.success("Папка для загрузки выбрана", {
          description: result.path,
        });
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
      toast.error("Не удалось выбрать папку");
    }
  };

  // Handle opening folder
  const handleOpenFolder = async () => {
    if (!downloadFolderPath) {
      toast.warning("Папка не выбрана");
      return;
    }

    try {
      const result = await window.yandexMusicMod.openFolder(downloadFolderPath);
      if (!result.success) {
        toast.error("Не удалось открыть папку", {
          description: result.error || "Неизвестная ошибка",
        });
      }
    } catch (error) {
      console.error("Failed to open folder:", error);
      toast.error("Не удалось открыть папку");
    }
  };

  const pageType = window.location.href.includes("/artist")
    ? pageTypeEnum.ARTIST
    : window.location.href.includes("/playlists")
      ? pageTypeEnum.PLAYLIST
      : window.location.href.includes("/album")
        ? pageTypeEnum.ALBUM
        : pageTypeEnum.OTHER;

  useEffect(() => {
    setDownloadType(pageType);
  }, [pageType]);

  const urlParams = new URLSearchParams(window.location.search);

  const collectionId =
    pageType === pageTypeEnum.ARTIST
      ? urlParams.get("artistId")
      : pageType === pageTypeEnum.ALBUM
        ? urlParams.get("albumId")
        : pageType === pageTypeEnum.PLAYLIST
          ? urlParams.get("playlistUuid")
          : null;

  const getTrackMetaQuery = useQuery({
    queryKey: ["player-test-track-meta"],
    queryFn: async () => {
      const data = getTrackMeta();
      if (data.isErr()) throw data.error;
      return data.value;
    },
    enabled: true,
    retry: false,
    staleTime: 500,
    refetchInterval: 500,
  });

  const currentTrackMeta = getTrackMetaQuery.data;
  const hasCurrentTrack = getTrackMetaQuery.isSuccess && Boolean(currentTrackMeta?.id);
  const canAddCurrentTrack = hasCurrentTrack && !isPreparing;

  function enqueueTracks(tracks: any[], quality: QualityEnum) {
    return downloadQueue.enqueue(
      tracks
        .filter((track) => track && track.id != null)
        .map((track) => ({
          trackId: String(track.id),
          trackMeta: track,
          quality,
          folderPath: downloadFolderPath || "",
        })),
    );
  }

  function handleAddCurrentTrack() {
    if (!currentTrackMeta?.id) {
      toast.error("Нет активного трека", {
        description: "Включите трек в плеере и попробуйте снова",
      });
      return;
    }

    if (!isTrackAvailable(currentTrackMeta)) {
      toast.error("Трек недоступен", {
        description: formatTrackLabel(currentTrackMeta),
      });
      return;
    }

    const result = enqueueTracks([currentTrackMeta], downloadQuality);
    if (result.added === 0) {
      toast.warning("Трек уже в очереди", {
        description: formatTrackLabel(currentTrackMeta),
      });
      return;
    }

    toast.success("Трек добавлен в очередь", {
      description: formatTrackLabel(currentTrackMeta),
    });
  }

  async function prepareAndEnqueueTracks(trackIds: string[], quality: QualityEnum) {
    if (trackIds.length === 0) {
      toast.warning("Список треков пуст");
      return;
    }

    const tracks: any[] = [];

    for (let i = 0; i < trackIds.length; i += TRACK_INFO_CHUNK_SIZE) {
      setPrepareStatusText(`Получение информации о треках ${Math.round((i / trackIds.length) * 100)}%`);
      setPrepareProgress((i / trackIds.length) * 100);

      const chunk = trackIds.slice(i, i + TRACK_INFO_CHUNK_SIZE);
      const newTracks = await getTracksInfo(chunk, true);

      if (newTracks.isErr()) {
        toast.error(`Произошла ошибка при получении информации о треках (${i} / ${trackIds.length})`, {
          description: newTracks.error,
        });
        return;
      }

      tracks.push(...newTracks.value);

      if (i + TRACK_INFO_CHUNK_SIZE < trackIds.length) {
        await delay(300);
      }
    }

    setPrepareStatusText("Добавление треков в очередь");
    setPrepareProgress(100);

    const result = enqueueTracks(tracks, quality);
    if (result.added === 0) {
      toast.warning("В очереди уже есть все эти треки");
      return;
    }

    toast.success("Треки добавлены в очередь", {
      description:
        result.skipped > 0
          ? `Добавлено: ${result.added}, уже в очереди: ${result.skipped}`
          : `Добавлено: ${result.added}`,
    });
  }

  async function downloadButtonClick() {
    if (isPreparing) return;

    if (downloadType === pageTypeEnum.OTHER) {
      handleAddCurrentTrack();
      return;
    }

    if (!collectionId) {
      toast.error("Не удалось определить страницу для загрузки");
      return;
    }

    setIsPreparing(true);
    setPrepareProgress(0);
    setPrepareStatusText("Получение информации о треках");

    try {
      switch (downloadType) {
        case pageTypeEnum.ALBUM: {
          const trackIds = await getAlbumTracks(collectionId);
          if (trackIds.isErr()) {
            toast.error("Произошла ошибка", {
              description: trackIds.error,
            });
            return;
          }
          await prepareAndEnqueueTracks(trackIds.value, downloadQuality);
          break;
        }

        case pageTypeEnum.ARTIST: {
          const trackIds = await getArtistTracks(collectionId);
          if (trackIds.isErr()) {
            toast.error("Произошла ошибка", {
              description: trackIds.error,
            });
            return;
          }
          await prepareAndEnqueueTracks(trackIds.value, downloadQuality);
          break;
        }

        case pageTypeEnum.PLAYLIST: {
          const trackIds = await getPlaylistTracks(collectionId);
          if (trackIds.isErr()) {
            toast.error("Произошла ошибка", {
              description: trackIds.error,
            });
            return;
          }
          await prepareAndEnqueueTracks(trackIds.value, downloadQuality);
          break;
        }

        default:
          toast.error("Неизвестный тип загрузки");
          break;
      }
    } finally {
      setIsPreparing(false);
      setPrepareProgress(0);
      setPrepareStatusText("");
    }
  }

  const isDownloadDisabled = isPreparing || (downloadType === pageTypeEnum.OTHER ? !hasCurrentTrack : !collectionId);

  const queueStatusText = isProcessing
    ? stopRequested
      ? "Останавливается после текущего трека…"
      : stats.downloading > 0
        ? "Идёт загрузка"
        : "Подготовка к загрузке"
    : stats.queued > 0
      ? "Загрузка остановлена"
      : stats.error > 0
        ? "Завершено с ошибками"
        : "Все загрузки готовы";

  return (
    <ExpandableCard title="Скачать треки" icon={<Download className="h-4 w-4" />} opened={true}>
      <div className="flex flex-col gap-5 pt-2 px-3">
        {isPreparing && (
          <div className="flex flex-col gap-3">
            <span className="text-sm text-foreground text-center">{prepareStatusText}</span>
            <Progress value={prepareProgress} />
          </div>
        )}

        {stats.total > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-border/60 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Очередь загрузок</span>
                <span className="text-xs text-muted-foreground break-words">{queueStatusText}</span>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {stats.finished} / {stats.total}
              </span>
            </div>

            <Progress value={stats.percent} />

            {(isProcessing || stats.queued > 0 || stats.done > 0 || stats.error > 0) && (
              <div className="flex flex-wrap gap-2">
                {isProcessing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadQueue.requestStop()}
                    disabled={stopRequested}
                    title="Текущий трек докачается, остальные останутся в очереди"
                  >
                    {stopRequested ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
                    {stopRequested ? "Останавливается…" : "Остановить"}
                  </Button>
                )}

                {!isProcessing && stats.queued > 0 && (
                  <Button variant="outline" size="sm" onClick={() => downloadQueue.resume()}>
                    <Play className="h-4 w-4" />
                    Продолжить
                  </Button>
                )}

                {stats.done > 0 && (
                  <Button variant="outline" size="sm" onClick={() => downloadQueue.clearCompleted()}>
                    <Trash2 className="h-4 w-4" />
                    Очистить готовые
                  </Button>
                )}

                {stats.error > 0 && (
                  <Button variant="outline" size="sm" onClick={() => downloadQueue.clearFailed()}>
                    <X className="h-4 w-4" />
                    Убрать ошибки
                  </Button>
                )}
              </div>
            )}

            <div className="flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-0.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 rounded-md border border-border/50 bg-background/40 px-2.5 py-2"
                >
                  <span className="mt-0.5 shrink-0">
                    <QueueStatusIcon status={item.status} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-foreground" title={item.title}>
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground" title={item.artists}>
                      {item.artists}
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 text-xs",
                        item.status === "error"
                          ? "line-clamp-2 break-words text-destructive"
                          : item.status === "downloading"
                            ? "text-foreground"
                            : "text-muted-foreground",
                      )}
                      title={item.status === "error" ? item.error : undefined}
                    >
                      {getItemStatusText(item.status, item.error)}
                    </div>
                  </div>

                  {item.status !== "downloading" && (
                    <div className="flex shrink-0 items-center gap-1">
                      {item.status === "error" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7"
                              onClick={() => downloadQueue.retryItem(item.id)}
                              aria-label="Повторить"
                            >
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Повторить</p>
                          </TooltipContent>
                        </Tooltip>
                      )}

                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            onClick={() => downloadQueue.removeItem(item.id)}
                            aria-label="Удалить из очереди"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Удалить из очереди</p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-4 items-center justify-center">
          <span className="text-sm text-foreground">Скачать</span>
          <Select value={downloadType.toString()} onValueChange={(value) => setDownloadType(parseInt(value, 10))}>
            <SelectTrigger className="text-foreground w-full">
              <SelectValue className="text-foreground" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={pageTypeEnum.OTHER.toString()}>Текущий трек</SelectItem>

              {pageType === pageTypeEnum.ALBUM && (
                <SelectItem value={pageTypeEnum.ALBUM.toString()}>Весь альбом</SelectItem>
              )}
              {pageType === pageTypeEnum.PLAYLIST && (
                <SelectItem value={pageTypeEnum.PLAYLIST.toString()}>Весь плейлист</SelectItem>
              )}
              {pageType === pageTypeEnum.ARTIST && (
                <SelectItem value={pageTypeEnum.ARTIST.toString()}>Все треки артиста</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-4 items-center justify-center">
          <span className="text-sm text-foreground">Качество</span>
          <Select value={downloadQuality} onValueChange={(value) => setDownloadQuality(value as QualityEnum)}>
            <SelectTrigger className="text-foreground w-full">
              <SelectValue className="text-foreground" />
            </SelectTrigger>
            <SelectContent>
              {Object.values(QualityEnum).map((quality) => (
                <SelectItem key={quality} value={quality}>
                  {qualityLabels[quality]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-3">
          <Input
            type="text"
            value={downloadFolderPath || "Папка не выбрана"}
            readOnly
            className="flex-1 text-sm cursor-default w-full"
            placeholder="Выберите папку для загрузки"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="p-2 h-9 w-9"
                onClick={handleSelectFolder}
                disabled={isPreparing}
              >
                <Folder className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Выбрать папку</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="p-2 h-9 w-9"
                onClick={handleOpenFolder}
                disabled={!downloadFolderPath}
              >
                <FolderOpen className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Открыть папку</p>
            </TooltipContent>
          </Tooltip>
        </div>

        <div className="flex flex-col gap-2">
          <Button variant="default" className="w-full" disabled={isDownloadDisabled} onClick={downloadButtonClick}>
            {isPreparing ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Подготовка…
              </>
            ) : (
              "Скачать"
            )}
          </Button>

          {downloadType !== pageTypeEnum.OTHER && (
            <Button variant="outline" className="w-full" disabled={!canAddCurrentTrack} onClick={handleAddCurrentTrack}>
              <Plus className="h-4 w-4" />
              Добавить текущий трек
            </Button>
          )}
        </div>

        <Alert variant="default" className="cursor-default">
          <Info />
          <div className="text-sm text-muted-foreground">
            Для загрузки всех треков артиста, плейлиста или альбома - откройте соответствующую страницу
          </div>
        </Alert>
      </div>
    </ExpandableCard>
  );
}
