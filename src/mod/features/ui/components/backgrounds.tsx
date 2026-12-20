import { useEffect, useRef, useState, type ChangeEvent } from "react";

import {
  BACKGROUND_LIMITS,
  BACKGROUND_SETTINGS_KEYS,
  type BackgroundFit,
  type BackgroundPresetFps,
} from "~/mod/features/backgrounds/settings";
import { refreshBackground } from "~/mod/features/backgrounds/backgrounds";
import {
  deleteBackgroundImage,
  getBackgroundImage,
  saveBackgroundImage,
  type BackgroundKind,
} from "~/mod/features/backgrounds/storage";
import {
  BACKGROUND_PRESETS,
  getBackgroundPreset,
  isBackgroundPresetId,
  mountBackgroundPreset,
  type BackgroundPresetId,
} from "~/mod/features/backgrounds/presets";
import {
  LIVE_VISUALS_KEYS,
  LIVE_VISUALS_LIMITS,
} from "~/mod/features/live-visuals/settings";

import { ExpandableCard } from "@ui/components/ui/expandable-card";
import { Label } from "@ui/components/ui/label";
import { Switch } from "@ui/components/ui/switch";
import { Button } from "@ui/components/ui/button";
import { If } from "@ui/components/ui/if";
import { Alert } from "@ui/components/ui/alert";
import { Slider } from "@ui/components/ui/slider";
import { Separator } from "@ui/components/ui/separator";
import { Input } from "@ui/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui/components/ui/select";
import { toast } from "sonner";

import { Film, Image as ImageIcon, Info, KeyRound, Link2, Loader2, Sparkles, Trash2, Upload } from "lucide-react";

import { SEASON_KEYS, SEASON_LABELS, type SeasonMode } from "~/mod/features/seasons/secret";
import { THEME_KEYS, THEME_LABELS, resolveSecret, type ThemeId } from "~/mod/features/themes/secret-codes";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_DIMENSION = 2560;
const KEEP_ORIGINAL_BYTES = 4 * 1024 * 1024;
const BASE_PRESET_COUNT = 8;
const BASE_PRESETS = BACKGROUND_PRESETS.slice(0, BASE_PRESET_COUNT);
const MORE_PRESETS = BACKGROUND_PRESETS.slice(BASE_PRESET_COUNT);

const FIT_OPTIONS: Array<{ value: BackgroundFit; label: string }> = [
  { value: "cover", label: "Заполнить экран" },
  { value: "contain", label: "Вписать целиком" },
  { value: "stretch", label: "Растянуть" },
  { value: "tile", label: "Плитка" },
];

function normalizeLink(raw: string): URL | null {
  try {
    let value = raw.trim();
    if (!value) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = "https://" + value;
    return new URL(value);
  } catch {
    return null;
  }
}

function parseYouTubeVideoId(raw: string): string | null {
  const parsed = normalizeLink(raw);
  if (!parsed) return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  let id: string | null = null;

  if (host === "youtu.be") {
    id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (/(^|\.)youtube\.com$/.test(host) || /(^|\.)youtube-nocookie\.com$/.test(host)) {
    if (parsed.pathname === "/watch") {
      id = parsed.searchParams.get("v");
    } else {
      const match = parsed.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/);
      id = match?.[1] ?? null;
    }
  }

  return id && /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

function isYouTubeHost(raw: string): boolean {
  const parsed = normalizeLink(raw);
  if (!parsed) return false;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  return host === "youtu.be" || /(^|\.)youtube\.com$/.test(host) || /(^|\.)youtube-nocookie\.com$/.test(host);
}

function isDirectVideoUrl(raw: string): boolean {
  const parsed = normalizeLink(raw);
  if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) return false;
  return /\.(mp4|webm|ogv|ogg|m4v|mov)$/i.test(parsed.pathname);
}

function getUrlFileName(raw: string, fallback: string): string {
  try {
    const parsed = normalizeLink(raw);
    const base = decodeURIComponent(parsed?.pathname.split("/").filter(Boolean).pop() ?? "");
    return base ? base.slice(0, 70) : fallback;
  } catch {
    return fallback;
  }
}

function buildPreviewYouTubeUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: videoId,
    controls: "0",
    modestbranding: "1",
    rel: "0",
    iv_load_policy: "3",
    playsinline: "1",
    disablekb: "1",
    fs: "0",
  });
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

function PresetPreviewCanvas({ presetId, fps }: { presetId: BackgroundPresetId; fps: BackgroundPresetFps }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountBackgroundPreset(canvas, presetId, { fps });
  }, [presetId, fps]);

  return <canvas ref={canvasRef} className="block h-36 w-full" aria-hidden="true" />;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load image"));
    image.src = src;
  });
}

async function prepareImage(file: File): Promise<string> {
  const original = await readFileAsDataUrl(file);

  // SVG и GIF лучше оставить как есть: вектор не теряет качество, а GIF — анимацию.
  if (file.type === "image/svg+xml" || file.type === "image/gif") return original;

  const shouldDownscale = file.size > KEEP_ORIGINAL_BYTES;
  if (!shouldDownscale) return original;

  try {
    const image = await loadImage(original);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
    if (scale >= 1) return original;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);

    const context = canvas.getContext("2d");
    if (!context) return original;

    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.9);
  } catch (error) {
    console.warn("[Backgrounds] Failed to downscale image, using original:", error);
    return original;
  }
}

export function Backgrounds() {
  const [enabled, setEnabled] = useState(false);
  const [blur, setBlur] = useState<number>(BACKGROUND_LIMITS.blur.fallback);
  const [dim, setDim] = useState<number>(BACKGROUND_LIMITS.dim.fallback);
  const [fit, setFit] = useState<BackgroundFit>("cover");
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [bgKind, setBgKind] = useState<BackgroundKind | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<BackgroundPresetId | null>(null);
  const [presetFps, setPresetFps] = useState<BackgroundPresetFps>(60);
  const [presetTab, setPresetTab] = useState<"base" | "more">("base");
  const [applyingPreset, setApplyingPreset] = useState<BackgroundPresetId | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const hasBackground = bgKind !== null;

  const [aurora, setAurora] = useState(true);
  const [auroraIntensity, setAuroraIntensity] = useState<number>(LIVE_VISUALS_LIMITS.auroraIntensity.fallback);
  const [wallpaper, setWallpaper] = useState(true);
  const [wallpaperOpacity, setWallpaperOpacity] = useState<number>(LIVE_VISUALS_LIMITS.wallpaperOpacity.fallback);
  const [livingCover, setLivingCover] = useState(true);

  const [seasonsUnlocked, setSeasonsUnlocked] = useState(false);
  const [seasonsEnabled, setSeasonsEnabled] = useState(false);
  const [seasonMode, setSeasonMode] = useState<SeasonMode>("auto");
  const [secretInput, setSecretInput] = useState("");
  const [secretError, setSecretError] = useState(false);
  const [checkingSecret, setCheckingSecret] = useState(false);
  const [unlockedThemes, setUnlockedThemes] = useState<string[]>([]);
  const [activeTheme, setActiveTheme] = useState<string>("default");

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const [
        savedEnabled,
        savedBlur,
        savedDim,
        savedFit,
        savedPresetFps,
        image,
        savedAurora,
        savedAuroraIntensity,
        savedWallpaper,
        savedWallpaperOpacity,
        savedLivingCover,
        savedSeasonsUnlocked,
        savedSeasonsEnabled,
        savedSeasonMode,
        savedThemesUnlocked,
        savedThemeActive,
      ] = await Promise.all([
        window.yandexMusicMod.getStorageValue(BACKGROUND_SETTINGS_KEYS.enabled),
        window.yandexMusicMod.getStorageValue(BACKGROUND_SETTINGS_KEYS.blur),
        window.yandexMusicMod.getStorageValue(BACKGROUND_SETTINGS_KEYS.dim),
        window.yandexMusicMod.getStorageValue(BACKGROUND_SETTINGS_KEYS.fit),
        window.yandexMusicMod.getStorageValue(BACKGROUND_SETTINGS_KEYS.presetFps),
        getBackgroundImage(),
        window.yandexMusicMod.getStorageValue(LIVE_VISUALS_KEYS.aurora),
        window.yandexMusicMod.getStorageValue(LIVE_VISUALS_KEYS.auroraIntensity),
        window.yandexMusicMod.getStorageValue(LIVE_VISUALS_KEYS.wallpaper),
        window.yandexMusicMod.getStorageValue(LIVE_VISUALS_KEYS.wallpaperOpacity),
        window.yandexMusicMod.getStorageValue(LIVE_VISUALS_KEYS.livingCover),
        window.yandexMusicMod.getStorageValue(SEASON_KEYS.unlocked),
        window.yandexMusicMod.getStorageValue(SEASON_KEYS.enabled),
        window.yandexMusicMod.getStorageValue(SEASON_KEYS.mode),
        window.yandexMusicMod.getStorageValue(THEME_KEYS.unlocked),
        window.yandexMusicMod.getStorageValue(THEME_KEYS.active),
      ]);

      setEnabled(savedEnabled === true);
      if (typeof savedBlur === "number") setBlur(savedBlur);
      if (typeof savedDim === "number") setDim(savedDim);
      if (savedFit === "cover" || savedFit === "contain" || savedFit === "stretch" || savedFit === "tile") {
        setFit(savedFit);
      }
      if (savedPresetFps === 120) setPresetFps(120);

      if (typeof savedAurora === "boolean") setAurora(savedAurora);
      if (typeof savedAuroraIntensity === "number") setAuroraIntensity(savedAuroraIntensity);
      if (typeof savedWallpaper === "boolean") setWallpaper(savedWallpaper);
      if (typeof savedWallpaperOpacity === "number") setWallpaperOpacity(savedWallpaperOpacity);
      if (typeof savedLivingCover === "boolean") setLivingCover(savedLivingCover);
      if (typeof savedSeasonsUnlocked === "boolean") setSeasonsUnlocked(savedSeasonsUnlocked);
      if (typeof savedSeasonsEnabled === "boolean") setSeasonsEnabled(savedSeasonsEnabled);
      if (
        savedSeasonMode === "auto" ||
        savedSeasonMode === "spring" ||
        savedSeasonMode === "summer" ||
        savedSeasonMode === "autumn" ||
        savedSeasonMode === "winter"
      ) {
        setSeasonMode(savedSeasonMode);
      }

      if (Array.isArray(savedThemesUnlocked)) {
        setUnlockedThemes(savedThemesUnlocked.filter((item): item is string => typeof item === "string"));
      }
      if (typeof savedThemeActive === "string") setActiveTheme(savedThemeActive);

      const kind: BackgroundKind | null = image
        ? (image.kind ?? (image.dataUrl ? "image" : null))
        : null;
      setBgKind(kind);
      setPreview(kind === "image" ? (image?.dataUrl ?? null) : null);
      setVideoId(kind === "youtube" ? (image?.videoId ?? null) : null);
      setVideoUrl(kind === "video" ? (image?.url ?? null) : null);
      const savedPresetId =
        kind === "preset" && isBackgroundPresetId(image?.presetId) ? image.presetId : null;
      setPresetId(savedPresetId);
      if (savedPresetId) {
        const presetIndex = BACKGROUND_PRESETS.findIndex((preset) => preset.id === savedPresetId);
        setPresetTab(presetIndex >= BASE_PRESET_COUNT ? "more" : "base");
      }
      setFileName(image?.name ?? null);
    })();
  }, []);

  const persist = (key: string, value: unknown) => {
    window.yandexMusicMod.setStorageValue(key, value);
  };

  const handleUnlockSeasons = async () => {
    setCheckingSecret(true);
    const result = await resolveSecret(secretInput);
    setCheckingSecret(false);

    if (!result) {
      setSecretError(true);
      return;
    }

    setSecretError(false);
    setSecretInput("");

    if (result.type === "season") {
      setSeasonsUnlocked(true);
      setSeasonsEnabled(true);
      persist(SEASON_KEYS.unlocked, true);
      persist(SEASON_KEYS.enabled, true);
      toast.success("Сезонные частицы открыты");
      return;
    }

    const theme = result.theme as ThemeId;
    const next = Array.from(new Set([...unlockedThemes, theme]));
    setUnlockedThemes(next);
    setActiveTheme(theme);
    persist(THEME_KEYS.unlocked, next);
    persist(THEME_KEYS.active, theme);
    toast.success(`Тема «${THEME_LABELS[theme]}» открыта`);
  };

  const resetBackgroundState = () => {
    setPreview(null);
    setVideoId(null);
    setVideoUrl(null);
    setPresetId(null);
    setBgKind(null);
    setFileName(null);
  };

  const handleToggle = (value: boolean) => {
    if (value && !hasBackground) {
      toast.error("Сначала выберите фон, видеофон или анимированную тему");
      return;
    }

    setEnabled(value);
    persist(BACKGROUND_SETTINGS_KEYS.enabled, value);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Выберите файл изображения");
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      toast.error("Файл слишком большой", { description: "Максимальный размер — 25 МБ." });
      return;
    }

    setIsSaving(true);

    try {
      const dataUrl = await prepareImage(file);
      const saved = await saveBackgroundImage({ kind: "image", name: file.name, mimeType: file.type, dataUrl });

      if (!saved) throw new Error("Failed to save background");

      setPreview(dataUrl);
      setVideoId(null);
      setVideoUrl(null);
      setPresetId(null);
      setBgKind("image");
      setFileName(file.name);
      setEnabled(true);
      persist(BACKGROUND_SETTINGS_KEYS.enabled, true);
      await refreshBackground();

      toast.success("Фон установлен");
    } catch (error) {
      console.error("[Backgrounds] Failed to set background:", error);
      toast.error("Не удалось установить фон");
    } finally {
      setIsSaving(false);
    }
  };

  const handleImportUrl = async () => {
    const raw = urlValue.trim();
    if (!raw) {
      toast.error("Вставьте ссылку на YouTube, страницу с видео или картинку");
      return;
    }

    setIsImporting(true);

    try {
      const youTubeId = parseYouTubeVideoId(raw);
      if (youTubeId) {
        const name = `YouTube — ${youTubeId}`;
        const saved = await saveBackgroundImage({
          kind: "youtube",
          name,
          mimeType: "video/youtube",
          videoId: youTubeId,
          url: raw,
        });
        if (!saved) throw new Error("Failed to save background");

        setBgKind("youtube");
        setPreview(null);
        setVideoId(youTubeId);
        setVideoUrl(null);
        setPresetId(null);
        setFileName(name);
        setUrlValue("");
        setEnabled(true);
        persist(BACKGROUND_SETTINGS_KEYS.enabled, true);
        await refreshBackground();

        toast.success("Видеофон YouTube установлен", { description: "Зацикленное видео без звука" });
        return;
      }

      if (isYouTubeHost(raw)) {
        throw new Error("Не удалось распознать видео YouTube — нужна ссылка на конкретное видео");
      }

      if (isDirectVideoUrl(raw)) {
        const name = getUrlFileName(raw, "Видеофон по ссылке");
        const saved = await saveBackgroundImage({
          kind: "video",
          name,
          mimeType: "video/mp4",
          url: raw,
        });
        if (!saved) throw new Error("Failed to save background");

        setBgKind("video");
        setPreview(null);
        setVideoId(null);
        setVideoUrl(raw);
        setPresetId(null);
        setFileName(name);
        setUrlValue("");
        setEnabled(true);
        persist(BACKGROUND_SETTINGS_KEYS.enabled, true);
        await refreshBackground();

        toast.success("Видеофон установлен", { description: "Видео зациклено и работает без звука" });
        return;
      }

      const result = await window.yandexMusicMod.importBackgroundFromUrl(raw);
      if (!result?.ok || !result.dataUrl) {
        throw new Error(result?.error || "Не удалось загрузить фон по ссылке");
      }

      if (!result.mimeType?.startsWith("image/")) {
        throw new Error("По ссылке не изображение");
      }

      let dataUrl = result.dataUrl;
      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      if (approxBytes > KEEP_ORIGINAL_BYTES && result.mimeType !== "image/svg+xml" && result.mimeType !== "image/gif") {
        try {
          const image = await loadImage(dataUrl);
          const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
          if (scale < 1) {
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(image.naturalWidth * scale);
            canvas.height = Math.round(image.naturalHeight * scale);
            const context = canvas.getContext("2d");
            if (context) {
              context.drawImage(image, 0, 0, canvas.width, canvas.height);
              dataUrl = canvas.toDataURL("image/jpeg", 0.9);
            }
          }
        } catch (error) {
          console.warn("[Backgrounds] Failed to downscale imported image:", error);
        }
      }

      const name = result.name?.trim() || "Фон по ссылке";
      const saved = await saveBackgroundImage({ kind: "image", name, mimeType: result.mimeType, dataUrl });
      if (!saved) throw new Error("Failed to save background");

      setBgKind("image");
      setPreview(dataUrl);
      setVideoId(null);
      setVideoUrl(null);
      setPresetId(null);
      setFileName(name);
      setUrlValue("");
      setEnabled(true);
      persist(BACKGROUND_SETTINGS_KEYS.enabled, true);
      await refreshBackground();

      toast.success("Фон установлен", { description: name });
    } catch (error) {
      console.error("[Backgrounds] Failed to import background by URL:", error);
      toast.error("Не удалось загрузить фон", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleApplyPreset = async (id: BackgroundPresetId) => {
    const preset = getBackgroundPreset(id);
    if (!preset) return;

    setApplyingPreset(id);

    try {
      const name = `Анимированный фон «${preset.name}»`;
      const saved = await saveBackgroundImage({
        kind: "preset",
        name,
        mimeType: "application/x-mod-preset",
        presetId: id,
      });
      if (!saved) throw new Error("Failed to save background");

      setBgKind("preset");
      setPreview(null);
      setVideoId(null);
      setVideoUrl(null);
      setPresetId(id);
      setFileName(name);
      setEnabled(true);
      persist(BACKGROUND_SETTINGS_KEYS.enabled, true);
      await refreshBackground();

      toast.success("Анимированный фон установлен", { description: preset.name });
    } catch (error) {
      console.error("[Backgrounds] Failed to apply preset:", error);
      toast.error("Не удалось установить анимированный фон");
    } finally {
      setApplyingPreset(null);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteBackgroundImage();
      resetBackgroundState();
      setEnabled(false);
      persist(BACKGROUND_SETTINGS_KEYS.enabled, false);
      await refreshBackground();

      toast.success("Фон удалён");
    } catch (error) {
      console.error("[Backgrounds] Failed to delete background:", error);
      toast.error("Не удалось удалить фон");
    }
  };

  return (
    <ExpandableCard title="Фоны интерфейса" icon={<ImageIcon className="h-4 w-4" />}>
      <div className="flex flex-col gap-5 pt-2 px-3">
        <Alert variant="default" className="cursor-default">
          <Info />
          <div className="text-sm text-muted-foreground">
            Своё изображение, зацикленное видео с YouTube или готовая анимированная тема на фоне приложения. Настройки
            хранятся локально на этом компьютере.
          </div>
        </Alert>

        <div className="flex flex-col gap-4 rounded-lg border border-border/60 p-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="h-4 w-4" />
            Живые эффекты
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="aurora-toggle" className="cursor-pointer">
                  Свечение плеера
                </Label>
                <span className="text-muted-foreground text-xs">
                  Медленный градиент внутри плеера, оттенок сдвигается по ходу трека.
                </span>
              </div>
              <Switch
                id="aurora-toggle"
                checked={aurora}
                onCheckedChange={(value) => {
                  setAurora(value);
                  persist(LIVE_VISUALS_KEYS.aurora, value);
                  void refreshBackground();
                }}
              />
            </div>

            <If condition={aurora}>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label>Насыщенность</Label>
                  <span className="text-muted-foreground text-xs">{auroraIntensity}%</span>
                </div>
                <Slider
                  min={LIVE_VISUALS_LIMITS.auroraIntensity.min}
                  max={LIVE_VISUALS_LIMITS.auroraIntensity.max}
                  step={1}
                  value={[auroraIntensity]}
                  onValueChange={(values) => setAuroraIntensity(values[0] ?? 0)}
                  onValueCommit={(values) => persist(LIVE_VISUALS_KEYS.auroraIntensity, values[0] ?? 0)}
                />
              </div>
            </If>
          </div>

          <Separator />

          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <Label htmlFor="wallpaper-toggle" className="cursor-pointer">
                  Текст песни на фоне
                </Label>
                <span className="text-muted-foreground text-xs">
                  Текущая строка огромными буквами за интерфейсом, подсветка идёт вместе с треком.
                </span>
              </div>
              <Switch
                id="wallpaper-toggle"
                checked={wallpaper}
                onCheckedChange={(value) => {
                  setWallpaper(value);
                  persist(LIVE_VISUALS_KEYS.wallpaper, value);
                }}
              />
            </div>

            <If condition={wallpaper}>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label>Прозрачность</Label>
                  <span className="text-muted-foreground text-xs">{wallpaperOpacity}%</span>
                </div>
                <Slider
                  min={LIVE_VISUALS_LIMITS.wallpaperOpacity.min}
                  max={LIVE_VISUALS_LIMITS.wallpaperOpacity.max}
                  step={1}
                  value={[wallpaperOpacity]}
                  onValueChange={(values) => setWallpaperOpacity(values[0] ?? 0)}
                  onValueCommit={(values) => persist(LIVE_VISUALS_KEYS.wallpaperOpacity, values[0] ?? 0)}
                />
              </div>
            </If>
          </div>

          <Separator />

          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="living-cover-toggle" className="cursor-pointer">
                Фон из обложки трека
              </Label>
              <span className="text-muted-foreground text-xs">
                На каждом треке фон сменяется размытой обложкой. Своё изображение остаётся запасным.
              </span>
            </div>
            <Switch
              id="living-cover-toggle"
              checked={livingCover}
              onCheckedChange={(value) => {
                setLivingCover(value);
                persist(LIVE_VISUALS_KEYS.livingCover, value);
                void refreshBackground();
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Switch id="backgrounds-toggle" checked={enabled} onCheckedChange={handleToggle} />
          <Label htmlFor="backgrounds-toggle" className="cursor-pointer">
            Свой фон интерфейса
          </Label>
        </div>

        {bgKind && (
          <div className="flex flex-col gap-2">
            {bgKind === "youtube" && videoId && (
              <div className="relative h-36 w-full overflow-hidden rounded-md border bg-black">
                <iframe
                  title="Предпросмотр видеофона YouTube"
                  src={buildPreviewYouTubeUrl(videoId)}
                  tabIndex={-1}
                  aria-hidden="true"
                  allow="autoplay; encrypted-media"
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    width: "max(100%, 640px)",
                    height: "max(100%, 360px)",
                    border: 0,
                    pointerEvents: "none",
                    transform: "translate(-50%, -50%)",
                  }}
                />
              </div>
            )}
            {bgKind === "video" && videoUrl && (
              <div className="relative h-36 w-full overflow-hidden rounded-md border bg-black">
                <video
                  src={videoUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
            )}
            {bgKind === "preset" && presetId && (
              <div className="overflow-hidden rounded-md border">
                <PresetPreviewCanvas presetId={presetId} fps={presetFps} />
              </div>
            )}
            {bgKind === "image" && preview && (
              <div
                className="h-36 w-full rounded-md border bg-cover bg-center"
                style={{ backgroundImage: `url("${preview}")` }}
              />
            )}
            {fileName && <span className="text-muted-foreground truncate text-xs">{fileName}</span>}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => void handleFileChange(event)}
          />

          <Button variant="default" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
            <Upload className="h-4 w-4" />
            {hasBackground ? "Заменить изображение" : "Выбрать изображение"}
          </Button>

          {hasBackground && (
            <Button variant="outline" size="sm" onClick={() => void handleDelete()} disabled={isSaving}>
              <Trash2 className="h-4 w-4" />
              Удалить фон
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="background-url" className="text-sm">
            Видеофон YouTube, MP4/WebM или картинка по ссылке
          </Label>
          <div className="flex gap-2">
            <Input
              id="background-url"
              value={urlValue}
              onChange={(event) => setUrlValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !isImporting) void handleImportUrl();
              }}
              placeholder="https://youtube.com/watch?v=... или https://.../video.mp4"
              className="flex-1"
              disabled={isImporting}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleImportUrl()}
              disabled={isImporting || !urlValue.trim()}
            >
              {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              Загрузить
            </Button>
          </div>
          <span className="text-muted-foreground text-xs">
            YouTube вставится как зацикленное видео без звука. Прямые ссылки .mp4/.webm/.ogv — как видеофон. Обычные
            сайты и картинки — как превью страницы или изображение.
          </span>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Film className="h-4 w-4" />
            Библиотека анимированных фонов
          </div>
          <span className="text-muted-foreground text-xs">
            Готовые живые фоны — нажми на карточку, чтобы поставить её на фон приложения. Анимация работает без звука и
            останавливается, когда окно не в фокусе.
          </span>

          <div className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-2.5 py-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-foreground text-xs font-medium">Плавность анимации</span>
              <span className="text-muted-foreground text-[10px]">Частота кадров анимированных фонов</span>
            </div>
            <div className="flex shrink-0 gap-1">
              {([60, 120] as BackgroundPresetFps[]).map((fps) => (
                <Button
                  key={fps}
                  type="button"
                  size="sm"
                  variant={presetFps === fps ? "default" : "outline"}
                  className="h-7 px-2 text-xs"
                  onClick={() => {
                    setPresetFps(fps);
                    persist(BACKGROUND_SETTINGS_KEYS.presetFps, fps);
                    void refreshBackground();
                  }}
                >
                  {fps} FPS
                </Button>
              ))}
            </div>
          </div>

          <div className="flex gap-1 rounded-md border border-border/60 p-1">
            <button
              type="button"
              onClick={() => setPresetTab("base")}
              className={`flex-1 rounded-sm px-2 py-1 text-xs font-medium transition-colors ${
                presetTab === "base"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Базовые
            </button>
            <button
              type="button"
              onClick={() => setPresetTab("more")}
              className={`flex-1 rounded-sm px-2 py-1 text-xs font-medium transition-colors ${
                presetTab === "more"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              + Больше фонов
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(presetTab === "base" ? BASE_PRESETS : MORE_PRESETS).map((preset) => {
              const active = bgKind === "preset" && presetId === preset.id;
              const busy = applyingPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => void handleApplyPreset(preset.id)}
                  disabled={applyingPreset !== null}
                  aria-pressed={active}
                  className={`group overflow-hidden rounded-md border text-left transition-colors disabled:pointer-events-none disabled:opacity-70 ${
                    active
                      ? "border-primary ring-1 ring-primary"
                      : "border-border/70 hover:border-foreground/30"
                  }`}
                >
                  <div className="relative h-16 w-full" style={{ background: preset.preview }}>
                    <span className="absolute left-1.5 top-1.5 rounded-sm bg-black/50 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                      {busy ? "Ставим…" : active ? "Активен" : "Анимация"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 bg-card px-2 py-1.5">
                    <span className="text-foreground text-xs font-medium">{preset.name}</span>
                    <span className="text-muted-foreground line-clamp-1 text-[10px]">{preset.description}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <If condition={enabled}>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Размытие</Label>
              <span className="text-muted-foreground text-xs">{blur} px</span>
            </div>
            <Slider
              min={BACKGROUND_LIMITS.blur.min}
              max={BACKGROUND_LIMITS.blur.max}
              step={1}
              value={[blur]}
              onValueChange={(values) => setBlur(values[0] ?? 0)}
              onValueCommit={(values) => persist(BACKGROUND_SETTINGS_KEYS.blur, values[0] ?? 0)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Затемнение</Label>
              <span className="text-muted-foreground text-xs">{dim}%</span>
            </div>
            <Slider
              min={BACKGROUND_LIMITS.dim.min}
              max={BACKGROUND_LIMITS.dim.max}
              step={1}
              value={[dim]}
              onValueChange={(values) => setDim(values[0] ?? 0)}
              onValueCommit={(values) => persist(BACKGROUND_SETTINGS_KEYS.dim, values[0] ?? 0)}
            />
          </div>

          {(!bgKind || bgKind === "image") && (
            <div className="flex flex-col gap-2">
              <Label>Как вписать изображение</Label>
              <Select
                value={fit}
                onValueChange={(value) => {
                  setFit(value as BackgroundFit);
                  persist(BACKGROUND_SETTINGS_KEYS.fit, value);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FIT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </If>

        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-border/70 p-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <KeyRound className="h-4 w-4" />
            Секретный раздел
          </div>

          <p className="text-muted-foreground text-xs">
            Введите код. Коды открывают сезонные частицы и темы оформления.
          </p>
          <div className="flex gap-2">
            <Input
              value={secretInput}
              onChange={(event) => {
                setSecretInput(event.target.value);
                setSecretError(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleUnlockSeasons();
              }}
              placeholder="Секретный код"
              className="flex-1"
            />
            <Button size="sm" onClick={() => void handleUnlockSeasons()} disabled={checkingSecret}>
              Открыть
            </Button>
          </div>
          {secretError && <span className="text-destructive text-xs">Неверный код</span>}

          {seasonsUnlocked && (
            <>
              <div className="flex items-center gap-3">
                <Switch
                  id="seasons-toggle"
                  checked={seasonsEnabled}
                  onCheckedChange={(value) => {
                    setSeasonsEnabled(value);
                    persist(SEASON_KEYS.enabled, value);
                  }}
                />
                <Label htmlFor="seasons-toggle" className="cursor-pointer">
                  Сезонные частицы
                </Label>
              </div>

              <div className="flex flex-col gap-2">
                <Label>Сезон</Label>
                <Select
                  value={seasonMode}
                  onValueChange={(value) => {
                    setSeasonMode(value as SeasonMode);
                    persist(SEASON_KEYS.mode, value);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SEASON_LABELS) as SeasonMode[]).map((key) => (
                      <SelectItem key={key} value={key}>
                        {SEASON_LABELS[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {unlockedThemes.length > 0 && (
            <div className="flex flex-col gap-2">
              <Label>Тема оформления</Label>
              <Select
                value={activeTheme}
                onValueChange={(value) => {
                  setActiveTheme(value);
                  persist(THEME_KEYS.active, value === "default" ? "" : value);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">По умолчанию</SelectItem>
                  {unlockedThemes.map((theme) => (
                    <SelectItem key={theme} value={theme}>
                      {THEME_LABELS[theme as ThemeId] ?? theme}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>
    </ExpandableCard>
  );
}
