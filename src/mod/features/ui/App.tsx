import { ThemeProvider } from "./contexts/ThemeContext";
import { useQuery } from "@tanstack/react-query";

import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@ui/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui/components/ui/tooltip";
import { ScrollArea } from "@ui/components/ui/scroll-area";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Toaster } from "@ui/components/ui/sonner";

import { Playground } from "@ui/components/playground";
import { IPChecker } from "@ui/components/ip-checker";
import { FontChanger } from "@ui/components/font-changer";
import { Devtools } from "@ui/components/devtools";
import { Downloader } from "@ui/components/downloader";
import { AutoBestQuality } from "@ui/components/auto-best-quality";
import { DiscordRPC } from "@ui/components/discord-rpc";
import { Settings } from "@ui/components/settings";
import { AutoLiker } from "@ui/components/auto-liker";
import { ExperimentsToggle } from "@ui/components/experiments-toggle";
import { ScaleChanger } from "@ui/components/scale-changer";
import { CustomThemes } from "@ui/components/custom-themes";
import { Lyrics } from "@ui/components/lyrics";
import { Backgrounds } from "@ui/components/backgrounds";
import { SeasonalParticles } from "@ui/components/seasonal-particles";
import { ThemeLayer } from "@ui/components/theme-layer";
import { EasterEggs } from "@ui/components/easter-eggs";
import { MascotCat } from "@ui/components/mascot-cat";
import { ThemeEditor } from "@ui/components/theme-editor";
import { CinemaMode, toggleCinemaMode } from "~/mod/features/cinema";
import { VinylMode, toggleVinylEnabled } from "~/mod/features/vinyl";
import { CommandPalette, type CommandAction } from "~/mod/features/command-palette";
import {
  PerformanceMode,
  getPerformanceMode,
  normalizePerformanceMode,
  setPerformanceMode,
  PERFORMANCE_MODE_LABELS,
} from "~/mod/features/performance";
import { SEASON_KEYS } from "~/mod/features/seasons/secret";
import { THEME_KEYS, THEME_LABELS, type ThemeId } from "~/mod/features/themes/secret-codes";

import { Button } from "./components/ui/button";

import logo from "@ui/assets/logo.webp?inline";
import discordBg from "@ui/assets/discord-bg.png?inline";
import boostyBg from "@ui/assets/boosty-bg.png?inline";

import { FaDiscord, FaGithub } from "react-icons/fa";
import { SiBoosty } from "react-icons/si";
import { RxUpdate } from "react-icons/rx";
import { Disc3 } from "lucide-react";

const IS_DEV = false;
const DISCORD_INVITE_URL = "https://discord.gg/4nK7nk2sY8";
const BOOSTY_URL = "https://boosty.to/yandexmusic";
const GITHUB_REPO_URL = "https://github.com/George5556/MASTER_Yandex/";

export default function App() {
  const [mountNode, setMountNode] = useState<HTMLDivElement | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(IS_DEV);
  const [devtoolsEnabled, setDevtoolsEnabled] = useState(false);

  useEffect(() => {
    const sidebar = document.getElementById("yandex-music-mod-sidebar");
    if (sidebar) sidebar.dataset.modReady = "1";

    return () => {
      sidebar?.removeAttribute("data-mod-ready");
    };
  }, []);

  const appMetaQuery = useQuery({
    queryKey: ["appMeta"],
    queryFn: async () => {
      const data = await fetch(
        "https://raw.githubusercontent.com/George5556/MASTER_Yandex/refs/heads/master/.meta/meta.json",
      );
      if (data.status !== 200) {
        throw new Error("Failed to fetch app meta");
      }
      return data.json();
    },
    enabled: true,
    retry: true,
  });

  useEffect(() => {
    (async () => {
      setDevtoolsEnabled((await window.yandexMusicMod.getStorageValue("devtools/enabled")) || false);
    })();

    window.yandexMusicMod.onStorageChanged((key: string, value: any) => {
      if (key.includes("devtools/enabled")) setDevtoolsEnabled(value);
    });
  }, []);

  useEffect(() => {
    const targetSelector = 'div[class*="NavbarDesktopUserWidget_userProfileContainer"]';
    const containerId = "mod-sheet-container";

    let currentMountNode: HTMLDivElement | null = null;
    let scheduled = false;

    const checkAndPlaceButton = () => {
      let container = document.getElementById(containerId) as HTMLDivElement | null;

      // Если кнопка уже стоит в навбаре — не трогаем DOM на каждое изменение страницы.
      if (container?.isConnected) {
        if (currentMountNode !== container) {
          currentMountNode = container;
          setMountNode(container);
        }
        return;
      }

      const targetElement = IS_DEV ? document.body : document.querySelector(targetSelector);

      if (targetElement) {
        if (!container) {
          container = document.createElement("div");
          container.id = containerId;
          container.style.display = "flex";
          container.style.width = "100%";
          container.style.justifyContent = "center";
          container.style.alignItems = "center";
          container.style.padding = "4px 8px";
          container.style.boxSizing = "border-box";
          container.style.flexShrink = "0";
        }

        if (container.parentNode !== targetElement.parentNode) {
          targetElement.parentNode?.insertBefore(container, targetElement);
        }

        if (currentMountNode !== container) {
          currentMountNode = container;
          setMountNode(container);
        }
      } else {
        if (container) {
          container.remove();
        }
        if (currentMountNode !== null) {
          currentMountNode = null;
          setMountNode(null);
        }
      }
    };

    // MutationObserver в Яндекс Музыке срабатывает очень часто (плеер, таймкоды,
    // анимации). Ограничиваем проверку одним requestAnimationFrame.
    const scheduleCheck = () => {
      if (scheduled) return;
      scheduled = true;

      requestAnimationFrame(() => {
        scheduled = false;
        checkAndPlaceButton();
      });
    };

    checkAndPlaceButton();

    const observer = new MutationObserver(scheduleCheck);

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      const container = document.getElementById(containerId);
      if (container) {
        container.remove();
      }
    };
  }, []);

  const commandActions = useMemo<CommandAction[]>(() => {
    const cycleSecretTheme = async () => {
      const [unlockedRaw, activeRaw] = await Promise.all([
        window.yandexMusicMod.getStorageValue(THEME_KEYS.unlocked),
        window.yandexMusicMod.getStorageValue(THEME_KEYS.active),
      ]);
      const unlocked = Array.isArray(unlockedRaw)
        ? unlockedRaw.filter((item): item is string => typeof item === "string" && item in THEME_LABELS)
        : [];

      if (unlocked.length === 0) {
        setIsSheetOpen(true);
        toast("Секретные темы ещё не открыты", {
          description: "Введи код в «Фоны интерфейса» → «Секретный раздел».",
        });
        return;
      }

      const active = typeof activeRaw === "string" ? activeRaw : "";
      const index = active ? unlocked.indexOf(active) : -1;
      const next = index < 0 ? unlocked[0] : index === unlocked.length - 1 ? "" : unlocked[index + 1];
      window.yandexMusicMod.setStorageValue(THEME_KEYS.active, next);
      toast(next ? `Тема: ${THEME_LABELS[next as ThemeId]}` : "Тема: по умолчанию");
    };

    const toggleParticles = async () => {
      const [enabledRaw, unlockedRaw] = await Promise.all([
        window.yandexMusicMod.getStorageValue(SEASON_KEYS.enabled),
        window.yandexMusicMod.getStorageValue(SEASON_KEYS.unlocked),
      ]);

      if (unlockedRaw !== true) {
        setIsSheetOpen(true);
        toast("Сезонные частицы ещё закрыты", {
          description: "Введи код 0583 в «Фоны интерфейса» → «Секретный раздел».",
        });
        return;
      }

      const next = enabledRaw !== true;
      window.yandexMusicMod.setStorageValue(SEASON_KEYS.enabled, next);
      toast(next ? "Сезонные частицы включены" : "Сезонные частицы выключены");
    };

    const cyclePerformance = () => {
      const order = ["off", "auto", "on"] as const;
      const current = normalizePerformanceMode(getPerformanceMode());
      const next = order[(order.indexOf(current) + 1) % order.length] ?? "off";
      setPerformanceMode(next);
      toast(`Производительность: ${PERFORMANCE_MODE_LABELS[next] ?? next}`);
    };

    return [
      {
        id: "atelier",
        title: "Vinyl Atelier 6.0",
        hint: "Открыть новую оболочку мода (F8)",
        keywords: ["atelier", "6.0", "дизайн", "оболочка", "vinyl"],
        run: () => {
          setIsSheetOpen(false);
          window.dispatchEvent(new Event("mod:open-atelier"));
        },
      },
      {
        id: "cinema",
        title: "Кино-режим",
        hint: "Скрыть интерфейс, оставить фон и текст (F10 / Esc)",
        keywords: ["кино", "cinema", "скрыть", "полный экран"],
        run: () => {
          const enabled = toggleCinemaMode();
          toast(enabled ? "Кино-режим включён" : "Кино-режим выключен", {
            description: enabled ? "Esc или F10 — выйти." : undefined,
          });
        },
      },
      {
        id: "vinyl",
        title: "Винил в плеере",
        hint: "Крутящаяся обложка-пластинка и тонарм",
        keywords: ["винил", "пластинка", "vinyl", "плеер"],
        run: () => {
          const next = toggleVinylEnabled();
          toast(next ? "Винил включён" : "Винил выключен");
        },
      },
      {
        id: "theme",
        title: "Сменить тему",
        hint: "Переключить открытую секретную тему",
        keywords: ["тема", "theme", "neon", "terminal", "vhs", "glass"],
        run: () => void cycleSecretTheme(),
      },
      {
        id: "particles",
        title: "Сезонные частицы",
        hint: "Снег, лепестки, листья или светлячки",
        keywords: ["частицы", "снег", "particles", "сезон"],
        run: () => void toggleParticles(),
      },
      {
        id: "backgrounds",
        title: "Фоны интерфейса",
        hint: "Открыть меню мода — раздел фонов",
        keywords: ["фон", "обои", "backgrounds"],
        run: () => {
          setIsSheetOpen(true);
          toast("Открыл меню мода — раздел «Фоны интерфейса»");
        },
      },
      {
        id: "download",
        title: "Скачать трек",
        hint: "Открыть меню мода — блок загрузки",
        keywords: ["скачать", "загрузка", "download"],
        run: () => {
          setIsSheetOpen(true);
          toast("Открыл меню мода — блок «Скачать треки»");
        },
      },
      {
        id: "open-menu",
        title: "Открыть меню мода",
        hint: "Все настройки Yandex Music Mod",
        keywords: ["меню", "настройки", "mod"],
        run: () => setIsSheetOpen(true),
      },
      {
        id: "performance",
        title: "Режим производительности",
        hint: "Переключить: выкл → авто → всегда включён",
        keywords: ["производительность", "fps", "лаги", "performance"],
        run: cyclePerformance,
      },
    ];
  }, []);

  const sheetTrigger = (
    <>
      <SheetTrigger className="flex w-full min-w-0 max-w-full shrink-0 items-center justify-center gap-2 overflow-hidden rounded-full border-2 border-[var(--ym-outline-color-primary-disabled)] px-2 py-[5px] text-[var(--ym-controls-color-primary-text-enabled_variant)] transition-colors duration-100 ease-in-out hover:bg-[var(--ym-surface-color-primary-enabled-list)]">
        <div
          className="h-[22px] w-[22px] shrink-0 bg-contain bg-no-repeat"
          style={{
            backgroundImage: `url(${logo})`,
          }}
        ></div>
        <span className="trigger-text hidden whitespace-nowrap lg:inline">Меню мода</span>
      </SheetTrigger>
      <Toaster position="bottom-right" />

      <SeasonalParticles />
      <ThemeLayer />
      <EasterEggs />
    </>
  );

  return (
    <ThemeProvider>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        {mountNode && createPortal(sheetTrigger, mountNode)}
        <SheetContent side="left" className="w-full" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div
            id="header"
            className="flex items-center justify-between px-4"
            style={{
              height: "var(--ym-spacer-size-xxxl)",
              backgroundColor: "var(--ym-background-color-primary-enabled-basic)",
            }}
          ></div>

          <div className="bg-secondary/20 m-3 mb-0 flex justify-between gap-2 rounded-md border px-3 py-2 shadow-sm">
            <div className="flex min-w-0 items-center gap-2">
              <MascotCat />
              <div className="flex min-w-0 flex-col leading-tight">
                <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                  <span className="text-foreground text-sm font-semibold">Yandex Music Mod</span>
                  <span className="text-muted-foreground text-[10px] font-semibold">
                    v{import.meta.env.VITE_MOD_VERSION}
                  </span>
                </div>
                <span className="dorogoy-rainbow text-[11px] font-semibold leading-none">modded by Dorogoy</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => window.open(DISCORD_INVITE_URL, "_blank", "noreferrer")}
                  >
                    <FaDiscord className="text-blue-500 h-[1.15rem]! w-[1.15rem]!" fill="currentColor" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Discord сервер</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => window.open(GITHUB_REPO_URL, "_blank", "noreferrer")}
                  >
                    <FaGithub className="text-foreground h-[1.15rem]! w-[1.15rem]!" fill="currentColor" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p>Исходный код на Github</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mx-4 mt-2 justify-center gap-2"
            onClick={() => {
              setIsSheetOpen(false);
              window.dispatchEvent(new Event("mod:open-atelier"));
            }}
          >
            <Disc3 className="h-4 w-4" />
            Открыть Vinyl Atelier 6.0
          </Button>

          <ScrollArea
            className="flex h-full flex-col p-1 pt-0 overflow-hidden overflow-x-auto overflow-y-auto rounded-md"
            viewportClassName="gap-2"
          >
            {/* Проверка IP адреса на геолокацию, отключил за ненадобностью */}
            {/* {devtoolsEnabled && <IPChecker />} */}

            {appMetaQuery.isSuccess &&
              appMetaQuery.data &&
              !String(import.meta.env.VITE_MOD_VERSION).includes("-") &&
              appMetaQuery.data.modStable !== import.meta.env.VITE_MOD_VERSION && (
                <div
                  className="m-4 py-4 px-5 flex flex-row justify-center items-center gap-3 bg-secondary border-border rounded-xl hover:scale-105 transition-all cursor-pointer"
                  onClick={() => window.open(appMetaQuery.data.downloadUrl, "_blank", "noreferrer")}
                >
                  <RxUpdate className="text-foreground h-[2.5rem]! w-[2.5rem]!" fill="currentColor" />
                  <div className="flex flex-col gap-1 justify-center items-start">
                    <span className="text-foreground text-base font-semibold">
                      Доступно обновление v{appMetaQuery.data.modStable}
                    </span>
                    <span className="text-muted-foreground text-sm">Нажмите, чтобы скачать новую версию мода</span>
                  </div>
                </div>
              )}

            <Downloader />
            <DiscordRPC />
            <AutoLiker />
            <Lyrics />
            <Backgrounds />
            <CustomThemes />
            <ThemeEditor />
            <FontChanger />
            <ScaleChanger />
            <PerformanceMode />
            <AutoBestQuality />

            <Settings />
            <Devtools />

            {devtoolsEnabled && (
              <>
                <ExperimentsToggle />
                {/* <Playground /> */}
              </>
            )}

            <div className="flex flex-col gap-4 justify-center items-center m-6 ">
              <div
                className="py-3 px-2 w-full flex flex-row justify-center items-center gap-4 border-violet-400 border-1 rounded-xl hover:scale-105 transition-all cursor-pointer opacity-90 dark:opacity-100"
                style={{
                  backgroundImage: `url(${discordBg})`,
                  backgroundSize: "contain",
                  backgroundRepeat: "repeat-x",
                  zoom: ".9",
                }}
                onClick={() => window.open(DISCORD_INVITE_URL, "_blank", "noreferrer")}
              >
                <FaDiscord className="text-white h-[2.5rem]! w-[2.5rem]!" fill="currentColor" />
                <div className="flex flex-col gap-1 justify-center items-start">
                  <span className="text-white text-lg font-semibold">Yandex Music Mod</span>
                  <span className="text-slate-200 text-sm mt-[-3px]">Присоединяйтесь к нам в Discord</span>
                </div>
              </div>

              {/* <div
                className="py-3 px-6 w-full flex flex-row justify-center items-center gap-4 border-amber-500 border-1 rounded-xl hover:scale-105 transition-all cursor-pointer opacity-90 dark:opacity-100"
                style={{
                  backgroundImage: `url(${boostyBg})`,
                  backgroundSize: "contain",
                  backgroundRepeat: "repeat-x",
                  zoom: ".9",
                }}
                onClick={() => window.open(BOOSTY_URL, "_blank", "noreferrer")}
              >
                <SiBoosty className="text-white h-[3rem]! w-[3rem]!" fill="currentColor" />
                <div className="flex flex-col gap-1 justify-center items-start">
                  <span className="text-white text-lg font-semibold">Поддержать на boosty</span>
                  <span className="text-white/80 text-sm mt-[-3px]">Ранний доступ к обновлениям и роль в Discord</span>
                </div>
              </div> */}
            </div>
          </ScrollArea>

          <div className="m-4 flex flex-row">
            <Button variant="default" className="flex-1 opacity-0" onClick={() => setIsSheetOpen(false)}>
              Сохранить
            </Button>
            <Button variant="outline" className="text-foreground flex-1" onClick={() => setIsSheetOpen(false)}>
              Назад
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      <CinemaMode />
      <VinylMode />
      <CommandPalette actions={commandActions} />
    </ThemeProvider>
  );
}
