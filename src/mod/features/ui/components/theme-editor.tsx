import { useEffect, useRef, useState } from "react";

import { Check, Info, Paintbrush, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Alert } from "@ui/components/ui/alert";
import { Button } from "@ui/components/ui/button";
import { ExpandableCard } from "@ui/components/ui/expandable-card";
import { Input } from "@ui/components/ui/input";
import { Label } from "@ui/components/ui/label";
import { Separator } from "@ui/components/ui/separator";
import { Slider } from "@ui/components/ui/slider";
import { cn } from "@ui/lib/utils";

import {
  CUSTOM_THEME_ACCENT_PRESETS,
  CUSTOM_THEME_KEYS,
  CUSTOM_THEME_LIMITS,
  DEFAULT_CUSTOM_THEME_ACCENT,
  MAX_CUSTOM_THEME_PRESET_NAME,
  MAX_CUSTOM_THEME_PRESETS,
  normalizeAccentColor,
  normalizePresets,
  normalizeThemeNumber,
  parseAccentDraft,
  toHex6,
  type CustomThemePreset,
} from "~/mod/features/custom-themes/settings";

function createPresetId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatPresetSummary(preset: CustomThemePreset): string {
  const blurLabel = preset.blur > 0 ? `размытие ${preset.blur} px` : "без размытия";
  const roundingLabel = preset.rounding > 0 ? `скругление ${preset.rounding} px` : "без скругления";
  return `${preset.accent} · ${preset.opacity}% · ${blurLabel} · ${roundingLabel}`;
}

function ThemeSlider(props: {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  valueLabel: string;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={props.id} className="cursor-default">
          {props.label}
        </Label>
        <span className="text-muted-foreground text-xs tabular-nums">{props.valueLabel}</span>
      </div>
      <Slider
        id={props.id}
        aria-label={props.label}
        min={props.min}
        max={props.max}
        step={props.step}
        value={[props.value]}
        onValueChange={(values) => props.onChange(values[0] ?? props.value)}
        onValueCommit={(values) => props.onCommit(values[0] ?? props.value)}
      />
      <p className="text-muted-foreground text-xs leading-relaxed">{props.hint}</p>
    </div>
  );
}

export function ThemeEditor() {
  const [enabled, setEnabled] = useState(false);
  const [accent, setAccent] = useState(DEFAULT_CUSTOM_THEME_ACCENT);
  const [accentDraft, setAccentDraft] = useState(DEFAULT_CUSTOM_THEME_ACCENT);
  const [opacity, setOpacity] = useState<number>(CUSTOM_THEME_LIMITS.opacity.fallback);
  const [blur, setBlur] = useState<number>(CUSTOM_THEME_LIMITS.blur.fallback);
  const [rounding, setRounding] = useState<number>(CUSTOM_THEME_LIMITS.rounding.fallback);
  const [presets, setPresets] = useState<CustomThemePreset[]>([]);
  const [presetName, setPresetName] = useState("");

  const accentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [savedEnabled, savedAccent, savedOpacity, savedBlur, savedRounding, savedPresets] = await Promise.all([
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.enabled),
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.accent),
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.opacity),
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.blur),
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.rounding),
        window.yandexMusicMod.getStorageValue(CUSTOM_THEME_KEYS.presets),
      ]);

      if (cancelled) return;

      const nextAccent = normalizeAccentColor(savedAccent) ?? DEFAULT_CUSTOM_THEME_ACCENT;
      setEnabled(savedEnabled === true);
      setAccent(nextAccent);
      setAccentDraft(nextAccent);
      setOpacity(normalizeThemeNumber(savedOpacity, CUSTOM_THEME_LIMITS.opacity));
      setBlur(normalizeThemeNumber(savedBlur, CUSTOM_THEME_LIMITS.blur));
      setRounding(normalizeThemeNumber(savedRounding, CUSTOM_THEME_LIMITS.rounding));
      setPresets(normalizePresets(savedPresets));
    })();

    const unsubscribe = window.yandexMusicMod.onStorageChanged((key: string, value: unknown) => {
      switch (key) {
        case CUSTOM_THEME_KEYS.enabled:
          setEnabled(value === true);
          break;
        case CUSTOM_THEME_KEYS.accent: {
          const next = normalizeAccentColor(value) ?? DEFAULT_CUSTOM_THEME_ACCENT;
          setAccent(next);
          if (document.activeElement !== accentInputRef.current) setAccentDraft(next);
          break;
        }
        case CUSTOM_THEME_KEYS.opacity:
          setOpacity(normalizeThemeNumber(value, CUSTOM_THEME_LIMITS.opacity));
          break;
        case CUSTOM_THEME_KEYS.blur:
          setBlur(normalizeThemeNumber(value, CUSTOM_THEME_LIMITS.blur));
          break;
        case CUSTOM_THEME_KEYS.rounding:
          setRounding(normalizeThemeNumber(value, CUSTOM_THEME_LIMITS.rounding));
          break;
        case CUSTOM_THEME_KEYS.presets:
          setPresets(normalizePresets(value));
          break;
      }
    }) as unknown as (() => void) | undefined;

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const persist = (key: string, value: unknown) => {
    window.yandexMusicMod.setStorageValue(key, value);
  };

  const accentHex = toHex6(accent) ?? "#4a9eff";
  const defaultHex = toHex6(DEFAULT_CUSTOM_THEME_ACCENT) ?? "#4a9eff";
  const accentDraftInvalid = accentDraft.trim() !== "" && parseAccentDraft(accentDraft) === null;
  const isDefault =
    accentHex === defaultHex &&
    opacity === CUSTOM_THEME_LIMITS.opacity.fallback &&
    blur === CUSTOM_THEME_LIMITS.blur.fallback &&
    rounding === CUSTOM_THEME_LIMITS.rounding.fallback;

  const applyAccent = (value: string) => {
    const normalized = normalizeAccentColor(value);
    if (!normalized) return;
    setAccent(normalized);
    setAccentDraft(normalized);
    persist(CUSTOM_THEME_KEYS.accent, normalized);
  };

  const handleAccentDraftChange = (raw: string) => {
    setAccentDraft(raw);
    const parsed = parseAccentDraft(raw);
    if (!parsed) return;
    setAccent(parsed);
    persist(CUSTOM_THEME_KEYS.accent, parsed);
  };

  const handleAccentDraftBlur = () => {
    const parsed = parseAccentDraft(accentDraft);
    if (!parsed) {
      setAccentDraft(accent);
      return;
    }
    setAccent(parsed);
    setAccentDraft(parsed);
    persist(CUSTOM_THEME_KEYS.accent, parsed);
  };

  const handleEnableTheme = () => {
    setEnabled(true);
    persist(CUSTOM_THEME_KEYS.enabled, true);
    toast.success("Собственная тема включена");
  };

  const handleReset = () => {
    setAccent(DEFAULT_CUSTOM_THEME_ACCENT);
    setAccentDraft(DEFAULT_CUSTOM_THEME_ACCENT);
    setOpacity(CUSTOM_THEME_LIMITS.opacity.fallback);
    setBlur(CUSTOM_THEME_LIMITS.blur.fallback);
    setRounding(CUSTOM_THEME_LIMITS.rounding.fallback);
    persist(CUSTOM_THEME_KEYS.accent, DEFAULT_CUSTOM_THEME_ACCENT);
    persist(CUSTOM_THEME_KEYS.opacity, CUSTOM_THEME_LIMITS.opacity.fallback);
    persist(CUSTOM_THEME_KEYS.blur, CUSTOM_THEME_LIMITS.blur.fallback);
    persist(CUSTOM_THEME_KEYS.rounding, CUSTOM_THEME_LIMITS.rounding.fallback);
    toast.success("Настройки темы сброшены", {
      description: enabled ? undefined : "Собственная тема выключена — изменения применятся после включения.",
    });
  };

  const handleSavePreset = () => {
    const name = presetName.trim().slice(0, MAX_CUSTOM_THEME_PRESET_NAME);
    if (!name) return;

    if (presets.length >= MAX_CUSTOM_THEME_PRESETS) {
      toast.error(`Можно сохранить не больше ${MAX_CUSTOM_THEME_PRESETS} пресетов`);
      return;
    }

    const preset: CustomThemePreset = {
      id: createPresetId(),
      name,
      accent,
      opacity,
      blur,
      rounding,
    };
    const next = normalizePresets([...presets, preset]);
    setPresets(next);
    persist(CUSTOM_THEME_KEYS.presets, next);
    setPresetName("");
    toast.success("Пресет сохранён");
  };

  const handleApplyPreset = (preset: CustomThemePreset) => {
    const nextAccent = normalizeAccentColor(preset.accent);
    if (!nextAccent) return;

    const nextOpacity = normalizeThemeNumber(preset.opacity, CUSTOM_THEME_LIMITS.opacity);
    const nextBlur = normalizeThemeNumber(preset.blur, CUSTOM_THEME_LIMITS.blur);
    const nextRounding = normalizeThemeNumber(preset.rounding, CUSTOM_THEME_LIMITS.rounding);

    setAccent(nextAccent);
    setAccentDraft(nextAccent);
    setOpacity(nextOpacity);
    setBlur(nextBlur);
    setRounding(nextRounding);

    persist(CUSTOM_THEME_KEYS.accent, nextAccent);
    persist(CUSTOM_THEME_KEYS.opacity, nextOpacity);
    persist(CUSTOM_THEME_KEYS.blur, nextBlur);
    persist(CUSTOM_THEME_KEYS.rounding, nextRounding);

    toast.success(`Пресет «${preset.name}» применён`, {
      description: enabled ? undefined : "Собственная тема выключена — изменения применятся после включения.",
    });
  };

  const handleDeletePreset = (preset: CustomThemePreset) => {
    const next = presets.filter((item) => item.id !== preset.id);
    setPresets(next);
    persist(CUSTOM_THEME_KEYS.presets, next);
  };

  return (
    <ExpandableCard title="Редактор темы" icon={<Paintbrush className="h-4 w-4" />}>
      <div className="flex flex-col gap-5 px-3 pt-2">
        {!enabled && (
          <Alert variant="default" className="cursor-default">
            <Info />
            <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
              <span>
                Собственная тема сейчас выключена. Параметры сохраняются, но применяются только к включённой теме.
              </span>
              <Button size="sm" variant="outline" onClick={handleEnableTheme}>
                Включить тему
              </Button>
            </div>
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="theme-accent-hex">Акцентный цвет</Label>
            <span className="text-muted-foreground font-mono text-xs">{accentHex}</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Выбрать акцентный цвет"
              value={accentHex}
              onChange={(event) => applyAccent(event.target.value)}
              className={cn(
                "h-9 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1 transition-colors duration-150 hover:bg-background/30 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                "[&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-0",
              )}
            />
            <Input
              ref={accentInputRef}
              id="theme-accent-hex"
              value={accentDraft}
              onChange={(event) => handleAccentDraftChange(event.target.value)}
              onBlur={handleAccentDraftBlur}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                } else if (event.key === "Escape") {
                  setAccentDraft(accent);
                  event.currentTarget.blur();
                }
              }}
              maxLength={7}
              spellCheck={false}
              autoComplete="off"
              placeholder={DEFAULT_CUSTOM_THEME_ACCENT}
              aria-invalid={accentDraftInvalid}
              aria-label="HEX-код акцентного цвета"
              className="font-mono uppercase"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CUSTOM_THEME_ACCENT_PRESETS.map((color) => {
              const selected = toHex6(color) === accentHex;
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`Акцент ${color}`}
                  aria-pressed={selected}
                  title={color}
                  onClick={() => applyAccent(color)}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border-2 transition-all duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    selected ? "border-foreground shadow-sm" : "border-transparent hover:border-muted-foreground/50",
                  )}
                  style={{ backgroundColor: color }}
                >
                  {selected && <Check className="h-4 w-4 text-white mix-blend-difference" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-4">
          <ThemeSlider
            id="theme-opacity-slider"
            label="Прозрачность панелей"
            hint="100% — как сейчас, ниже — сквозь панели темы просвечивает фон."
            value={opacity}
            min={CUSTOM_THEME_LIMITS.opacity.min}
            max={CUSTOM_THEME_LIMITS.opacity.max}
            step={CUSTOM_THEME_LIMITS.opacity.step}
            valueLabel={`${opacity}%`}
            onChange={setOpacity}
            onCommit={(value) => persist(CUSTOM_THEME_KEYS.opacity, value)}
          />

          <ThemeSlider
            id="theme-blur-slider"
            label="Размытие фона"
            hint="Размывает фон под плеером, шапкой и меню. Пока размытие включено, панели темы остаются полупрозрачными (не плотнее 82%)."
            value={blur}
            min={CUSTOM_THEME_LIMITS.blur.min}
            max={CUSTOM_THEME_LIMITS.blur.max}
            step={CUSTOM_THEME_LIMITS.blur.step}
            valueLabel={blur > 0 ? `${blur} px` : "Выкл"}
            onChange={setBlur}
            onCommit={(value) => persist(CUSTOM_THEME_KEYS.blur, value)}
          />

          <ThemeSlider
            id="theme-rounding-slider"
            label="Скругление плеера"
            hint="Скругляет нижний плеер. Остальные элементы интерфейса тема не меняет; 0 — оставить штатное скругление."
            value={rounding}
            min={CUSTOM_THEME_LIMITS.rounding.min}
            max={CUSTOM_THEME_LIMITS.rounding.max}
            step={CUSTOM_THEME_LIMITS.rounding.step}
            valueLabel={rounding > 0 ? `${rounding} px` : "Как сейчас"}
            onChange={setRounding}
            onCommit={(value) => persist(CUSTOM_THEME_KEYS.rounding, value)}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs leading-relaxed">
            Сброс вернёт синий акцент и исходные панели без эффектов. Сохранённые пресеты останутся.
          </p>
          <Button variant="outline" size="sm" onClick={handleReset} disabled={isDefault} className="shrink-0">
            <RotateCcw className="h-4 w-4" />
            Сбросить
          </Button>
        </div>

        <Separator />

        <div className="flex flex-col gap-3 pb-2">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="theme-preset-name">Пресеты</Label>
            <p className="text-muted-foreground text-xs">
              Сохраните текущие цвет и эффекты, чтобы вернуться к ним одним нажатием.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              id="theme-preset-name"
              value={presetName}
              maxLength={MAX_CUSTOM_THEME_PRESET_NAME}
              placeholder="Название пресета"
              autoComplete="off"
              onChange={(event) => setPresetName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSavePreset();
                }
              }}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleSavePreset}
              disabled={!presetName.trim() || presets.length >= MAX_CUSTOM_THEME_PRESETS}
              className="h-9 shrink-0"
            >
              <Save className="h-4 w-4" />
              Сохранить
            </Button>
          </div>

          {presets.length >= MAX_CUSTOM_THEME_PRESETS && (
            <p className="text-muted-foreground text-xs">
              Достигнут лимит: {MAX_CUSTOM_THEME_PRESETS} пресетов. Удалите лишний, чтобы сохранить новый.
            </p>
          )}

          {presets.length === 0 ? (
            <p className="text-muted-foreground rounded-md border border-dashed border-border/70 px-3 py-2 text-xs">
              Пока нет сохранённых пресетов.
            </p>
          ) : (
            <ul className="divide-border/60 overflow-hidden rounded-md border border-border/60 divide-y">
              {presets.map((preset) => {
                const presetHex = toHex6(preset.accent) ?? accentHex;
                const summary = formatPresetSummary(preset);
                return (
                  <li key={preset.id} className="flex min-w-0 items-center gap-2 px-2.5 py-2">
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: presetHex }}
                      aria-hidden="true"
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{preset.name}</span>
                      <span className="text-muted-foreground truncate text-[11px] tabular-nums" title={summary}>
                        {summary}
                      </span>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0" onClick={() => handleApplyPreset(preset)}>
                      Применить
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="shrink-0"
                      aria-label={`Удалить пресет «${preset.name}»`}
                      onClick={() => handleDeletePreset(preset)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </ExpandableCard>
  );
}
