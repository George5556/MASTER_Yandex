import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/** Событие, которым дефолтные команды сообщают приложению о своём вызове. */
export const MOD_COMMAND_EVENT = "mod:command";

export interface CommandAction {
  /** Уникальный идентификатор команды. */
  id: string;
  /** Основная подпись в списке. */
  title: string;
  /** Необязательное пояснение под заголовком. */
  hint?: string;
  /** Дополнительные слова для поиска (синонимы, английские названия и т.п.). */
  keywords?: string[];
  /** Выполнение команды. Вызывается после закрытия палитры. */
  run(): void;
}

export interface CommandPaletteProps {
  /**
   * Свой список команд. Если не передан — используются дефолтные команды мода,
   * который диспатчат `window` CustomEvent("mod:command", { detail: { id } }).
   * Пустой массив `[]` отключает все команды.
   */
  actions?: CommandAction[];
  /** Подсказка в поле поиска. */
  placeholder?: string;
}

export const DEFAULT_COMMAND_IDS = [
  "cinema",
  "vinyl",
  "theme",
  "particles",
  "backgrounds",
  "download",
  "open-menu",
  "performance",
] as const;

export type DefaultModCommandId = (typeof DEFAULT_COMMAND_IDS)[number];

export function dispatchModCommand(id: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(MOD_COMMAND_EVENT, { detail: { id } }));
}

const DEFAULT_ACTION_META: Record<
  DefaultModCommandId,
  { title: string; hint: string; keywords: string[] }
> = {
  cinema: {
    title: "Кино-режим",
    hint: "Клипы и атмосферный фон",
    keywords: ["кино", "кинорежим", "видео", "клипы", "режим"],
  },
  vinyl: {
    title: "Виниловый проигрыватель",
    hint: "Пластинка вместо обложки",
    keywords: ["винил", "пластинка", "проигрыватель", "обложка"],
  },
  theme: {
    title: "Сменить тему",
    hint: "Оформление и акцентный цвет",
    keywords: ["тема", "темы", "оформление", "акцент", "цвета", "стиль"],
  },
  particles: {
    title: "Сезонные частицы",
    hint: "Снег, листья и праздничные эффекты",
    keywords: ["частицы", "сезон", "снег", "листья", "эффекты", "погода"],
  },
  backgrounds: {
    title: "Фоны интерфейса",
    hint: "Свои изображения и размытие",
    keywords: ["фон", "фоны", "обои", "изображения", "background"],
  },
  download: {
    title: "Скачать трек",
    hint: "Загрузка музыки на диск",
    keywords: ["скачать", "скачивание", "загрузка", "загрузить", "трек", "музыка", "mp3"],
  },
  "open-menu": {
    title: "Открыть меню мода",
    hint: "Все настройки Yandex Music Mod",
    keywords: ["меню", "меню мода", "мод", "настройки", "open menu", "sidebar"],
  },
  performance: {
    title: "Режим производительности",
    hint: "Меньше анимаций и нагрузки",
    keywords: ["производительность", "оптимизация", "экономия", "ресурсы", "fps", "ускорение", "лаг"],
  },
};

export const DEFAULT_COMMAND_ACTIONS: readonly CommandAction[] = DEFAULT_COMMAND_IDS.map((id) => {
  const meta = DEFAULT_ACTION_META[id];
  return {
    id,
    title: meta.title,
    hint: meta.hint,
    keywords: [id, ...meta.keywords],
    run: () => dispatchModCommand(id),
  };
});

function normalizeSearch(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreToken(action: CommandAction, token: string): number {
  const title = normalizeSearch(action.title);
  if (title === token) return 100;
  if (title.startsWith(token)) return 70;
  if (title.includes(token)) return 50;

  const keywords = Array.isArray(action.keywords) ? action.keywords : [];
  let keywordScore = 0;
  for (const rawKeyword of keywords) {
    if (typeof rawKeyword !== "string") continue;
    const keyword = normalizeSearch(rawKeyword);
    if (!keyword) continue;
    if (keyword === token) keywordScore = Math.max(keywordScore, 40);
    else if (keyword.startsWith(token)) keywordScore = Math.max(keywordScore, 30);
    else if (keyword.includes(token)) keywordScore = Math.max(keywordScore, 20);
  }
  if (keywordScore > 0) return keywordScore;

  const id = normalizeSearch(action.id);
  if (id === token) return 35;
  if (id.startsWith(token)) return 25;
  if (id.includes(token)) return 15;

  if (action.hint) {
    const hint = normalizeSearch(action.hint);
    if (hint.includes(token)) return 8;
  }

  return 0;
}

/**
 * Фильтрует и сортирует команды по релевантности.
 * Все слова запроса должны найтись в названии, ключевых словах, id или подсказке.
 */
export function filterCommandActions(
  actions: readonly CommandAction[],
  query: string,
): CommandAction[] {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return [...actions];

  const tokens = normalizedQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) return [...actions];

  const scored: Array<{ action: CommandAction; score: number; index: number }> = [];

  for (let index = 0; index < actions.length; index += 1) {
    const action = actions[index];
    if (!action) continue;

    let total = 0;
    let matchesAll = true;
    for (const token of tokens) {
      const score = scoreToken(action, token);
      if (score === 0) {
        matchesAll = false;
        break;
      }
      total += score;
    }

    if (matchesAll) scored.push({ action, score: total, index });
  }

  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((entry) => entry.action);
}

const PALETTE_STYLES = `
  .mod-cp-overlay {
    animation: mod-cp-fade-in 120ms ease-out both;
  }

  .mod-cp-panel {
    animation: mod-cp-panel-in 150ms cubic-bezier(0.16, 1, 0.3, 1) both;
    box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.6), 0 2px 10px rgba(0, 0, 0, 0.25);
  }

  .mod-cp-list {
    scrollbar-width: thin;
    scrollbar-color: color-mix(in srgb, var(--foreground, #fafafa) 18%, transparent) transparent;
  }

  .mod-cp-list::-webkit-scrollbar {
    width: 8px;
  }

  .mod-cp-list::-webkit-scrollbar-track {
    background: transparent;
  }

  .mod-cp-list::-webkit-scrollbar-thumb {
    border: 2px solid transparent;
    border-radius: 9999px;
    background: color-mix(in srgb, var(--foreground, #fafafa) 18%, transparent);
    background-clip: padding-box;
  }

  .mod-cp-list::-webkit-scrollbar-thumb:hover {
    background: color-mix(in srgb, var(--foreground, #fafafa) 30%, transparent);
    background-clip: padding-box;
  }

  @keyframes mod-cp-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes mod-cp-panel-in {
    from { opacity: 0; transform: translateY(-6px) scale(0.985); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .mod-cp-overlay,
    .mod-cp-panel {
      animation: none;
    }
  }
`;

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-border/80 bg-muted/40 px-1 font-sans text-[10px] font-medium leading-none text-muted-foreground">
      {children}
    </kbd>
  );
}

function pluralizeCommands(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} команда`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} команды`;
  return `${count} команд`;
}

export function CommandPalette({
  actions,
  placeholder = "Поиск команд…",
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const resolvedActions = actions ?? DEFAULT_COMMAND_ACTIONS;
  const filteredActions = useMemo(
    () => filterCommandActions(resolvedActions, query),
    [resolvedActions, query],
  );

  const openRef = useRef(false);
  const queryRef = useRef("");
  const activeIndexRef = useRef(0);
  const actionsRef = useRef<readonly CommandAction[]>(resolvedActions);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const restoreFrameRef = useRef<number | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);

  const reactId = useId();
  const inputId = `${reactId}-input`;
  const listboxId = `${reactId}-listbox`;
  const optionIdPrefix = `${reactId}-option`;

  useEffect(() => {
    actionsRef.current = resolvedActions;
  }, [resolvedActions]);

  const cancelScheduledRestore = useCallback(() => {
    if (restoreFrameRef.current !== null) {
      cancelAnimationFrame(restoreFrameRef.current);
      restoreFrameRef.current = null;
    }
  }, []);

  const scheduleFocusRestore = useCallback(() => {
    cancelScheduledRestore();
    const previous = previousFocusRef.current;
    previousFocusRef.current = null;
    if (!previous) return;

    restoreFrameRef.current = requestAnimationFrame(() => {
      restoreFrameRef.current = null;
      const active = document.activeElement;
      const focusIsFree =
        active === null || active === document.body || active === document.documentElement;

      // Если команда уже перевела фокус (например, открыла меню мода), не перебиваем его.
      if (!focusIsFree || !previous.isConnected) return;

      try {
        previous.focus({ preventScroll: true });
      } catch {
        // Предыдущий элемент мог стать недоступным для фокуса.
      }
    });
  }, [cancelScheduledRestore]);

  useEffect(() => cancelScheduledRestore, [cancelScheduledRestore]);

  const openPalette = useCallback(() => {
    if (openRef.current) return;
    cancelScheduledRestore();

    const active = document.activeElement;
    previousFocusRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;

    openRef.current = true;
    queryRef.current = "";
    activeIndexRef.current = 0;
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }, [cancelScheduledRestore]);

  const hidePalette = useCallback(
    (restoreFocus: boolean) => {
      if (!openRef.current) return;

      openRef.current = false;
      queryRef.current = "";
      activeIndexRef.current = 0;
      setOpen(false);
      setQuery("");
      setActiveIndex(0);

      if (restoreFocus) {
        scheduleFocusRestore();
      } else {
        cancelScheduledRestore();
        previousFocusRef.current = null;
      }
    },
    [cancelScheduledRestore, scheduleFocusRestore],
  );

  const dismissPalette = useCallback(() => hidePalette(true), [hidePalette]);

  const runAction = useCallback(
    (action: CommandAction | undefined) => {
      if (!action) return;
      hidePalette(false);
      try {
        action.run();
      } catch (error) {
        console.error(`[command-palette] Команда "${action.id}" завершилась с ошибкой:`, error);
      }
    },
    [hidePalette],
  );

  // Глобальный слушатель: при закрытой палитре реагируем только на Ctrl/Cmd+K,
  // остальные клавиши уходят в Яндекс Музыку без изменений.
  useEffect(() => {
    const handleWindowKeyDown = (event: KeyboardEvent) => {
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
      const isK = event.code === "KeyK" || key === "k" || key === "к";
      const isToggleShortcut =
        (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && isK;

      if (isToggleShortcut) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        if (event.repeat) return;
        if (openRef.current) dismissPalette();
        else openPalette();
        return;
      }

      if (!openRef.current) return;

      const isComposing = event.isComposing || event.keyCode === 229;

      if (event.key === "Escape") {
        if (isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        dismissPalette();
        return;
      }

      const target = event.target;
      const insidePalette =
        target instanceof Node && panelRef.current?.contains(target) === true;
      if (!insidePalette || isComposing) return;

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        const list = filterCommandActions(actionsRef.current, queryRef.current);
        if (list.length === 0) return;

        const current = activeIndexRef.current;
        const next =
          event.key === "ArrowDown"
            ? (current + 1) % list.length
            : (current - 1 + list.length) % list.length;
        activeIndexRef.current = next;
        setActiveIndex(next);
        return;
      }

      if (event.key === "Enter") {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        const list = filterCommandActions(actionsRef.current, queryRef.current);
        const action = list[activeIndexRef.current] ?? list[0];
        if (action) runAction(action);
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      }
    };

    window.addEventListener("keydown", handleWindowKeyDown, true);
    return () => window.removeEventListener("keydown", handleWindowKeyDown, true);
  }, [dismissPalette, openPalette, runAction]);

  // Пока палитра открыта, не даём нажатиям из неё всплывать к хоткеям Яндекс Музыки.
  // События ввода (input/change) не трогаем, поэтому React onChange работает как обычно.
  useLayoutEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;

    const stopKeyEvent = (event: KeyboardEvent) => event.stopPropagation();
    panel.addEventListener("keydown", stopKeyEvent);
    panel.addEventListener("keyup", stopKeyEvent);
    panel.addEventListener("keypress", stopKeyEvent);

    return () => {
      panel.removeEventListener("keydown", stopKeyEvent);
      panel.removeEventListener("keyup", stopKeyEvent);
      panel.removeEventListener("keypress", stopKeyEvent);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Держим активную строку в пределах отфильтрованного списка.
  useEffect(() => {
    if (!open) return;
    const maxIndex = Math.max(0, filteredActions.length - 1);
    if (activeIndexRef.current > maxIndex) {
      activeIndexRef.current = maxIndex;
      setActiveIndex(maxIndex);
    }
  }, [filteredActions, open]);

  // Прокручиваем список только внутри палитры, не задевая страницу.
  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    const item = itemRefs.current[activeIndex];
    if (!list || !item) return;

    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (itemRect.top < listRect.top) {
      list.scrollTop -= listRect.top - itemRect.top;
    } else if (itemRect.bottom > listRect.bottom) {
      list.scrollTop += itemRect.bottom - listRect.bottom;
    }
  }, [activeIndex, filteredActions, open]);

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextQuery = event.target.value;
    queryRef.current = nextQuery;
    activeIndexRef.current = 0;
    setQuery(nextQuery);
    setActiveIndex(0);
    if (listRef.current) listRef.current.scrollTop = 0;
  };

  const setActiveIndexAt = (index: number) => {
    if (activeIndexRef.current === index) return;
    activeIndexRef.current = index;
    setActiveIndex(index);
  };

  if (!open) return null;

  const totalCount = resolvedActions.length;
  const activeAction = filteredActions[activeIndex];
  const activeOptionId = activeAction ? `${optionIdPrefix}-${activeIndex}` : undefined;
  const summary = query.trim()
    ? `${filteredActions.length} из ${totalCount}`
    : pluralizeCommands(totalCount);

  return createPortal(
    <>
      <style>{PALETTE_STYLES}</style>
      <div
        className="mod-cp-overlay fixed inset-0 z-[100000] flex items-start justify-center overflow-y-auto bg-black/55 px-3 pb-6 pt-[10vh] backdrop-blur-[2px]"
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          dismissPalette();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Командная палитра"
          className="mod-cp-panel bg-popover text-popover-foreground flex w-full max-w-[560px] flex-col overflow-hidden rounded-xl border border-border"
        >
          <div className="flex h-[52px] shrink-0 items-center gap-3 border-b border-border/70 px-4">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4 shrink-0 text-muted-foreground"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" />
            </svg>
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              aria-autocomplete="list"
              aria-label="Поиск команд"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={placeholder}
              value={query}
              onChange={handleQueryChange}
              className="h-12 min-w-0 flex-1 border-0 bg-transparent p-0 text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              aria-label="Закрыть командную палитру"
              className="shrink-0 cursor-pointer rounded border border-border/80 bg-muted/40 px-1.5 py-1 font-sans text-[10px] font-medium leading-none text-muted-foreground transition-colors duration-100 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onMouseDown={(event) => event.preventDefault()}
              onClick={dismissPalette}
            >
              Esc
            </button>
          </div>

          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label="Команды"
            className="mod-cp-list relative max-h-[min(360px,52vh)] overflow-y-auto overscroll-contain p-1.5"
          >
            {filteredActions.length === 0 ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center gap-1 px-6 py-10 text-center"
              >
                <span className="text-sm font-medium text-foreground">
                  {totalCount === 0 ? "Команды не подключены" : "Ничего не найдено"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {totalCount === 0
                    ? "Передайте список команд через проп actions"
                    : "Попробуйте изменить запрос или проверить раскладку"}
                </span>
              </div>
            ) : (
              filteredActions.map((action, index) => {
                const active = index === activeIndex;
                return (
                  <div
                    key={`${action.id}-${index}`}
                    id={`${optionIdPrefix}-${index}`}
                    ref={(node) => {
                      itemRefs.current[index] = node;
                    }}
                    role="option"
                    aria-selected={active}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseMove={() => setActiveIndexAt(index)}
                    onClick={() => runAction(action)}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors duration-100 select-none ${
                      active ? "bg-accent text-accent-foreground" : "text-foreground/90"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-4 w-[2px] shrink-0 rounded-full transition-colors duration-100 ${
                        active ? "bg-primary" : "bg-transparent"
                      }`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium leading-5">
                        {action.title}
                      </span>
                      {action.hint ? (
                        <span className="mt-0.5 block truncate text-xs leading-4 text-muted-foreground">
                          {action.hint}
                        </span>
                      ) : null}
                    </span>
                    {active ? (
                      <span className="shrink-0">
                        <Kbd>Enter</Kbd>
                      </span>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/70 px-4 py-2.5">
            <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                навигация
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Enter</Kbd>
                выбрать
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Esc</Kbd>
                закрыть
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground sm:hidden">↑↓ · Enter · Esc</span>
            <span className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {summary}
            </span>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
