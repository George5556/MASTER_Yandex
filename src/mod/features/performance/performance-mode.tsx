import { Info, Gauge } from "lucide-react";

import { ExpandableCard } from "@ui/components/ui/expandable-card";
import { Alert } from "@ui/components/ui/alert";
import { Label } from "@ui/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@ui/components/ui/select";

import { usePerformanceState } from "./hooks";
import { PERFORMANCE_MODE_LABELS, PERFORMANCE_MODES, normalizePerformanceMode, setPerformanceMode } from "./mode";

export function PerformanceMode() {
  const state = usePerformanceState();

  const statusText = !state.loaded
    ? "Загружаем настройку…"
    : state.mode === "on"
      ? "Облегчённый режим включён вручную."
      : state.mode === "auto"
        ? state.lite
          ? "Лёгкий режим включился автоматически из-за низкого FPS."
          : "Сейчас обычный режим. Если FPS надолго упадёт ниже 40, лёгкий режим включится сам."
        : "Облегчённый режим выключен.";

  return (
    <ExpandableCard title="Производительность" icon={<Gauge className="h-4 w-4" />}>
      <div className="flex flex-col gap-5 pt-2 px-3">
        <Alert variant="default" className="cursor-default">
          <Info />
          <div className="text-sm text-muted-foreground">
            Лёгкий режим отключает анимацию свечения плеера и обложки, частицы, тень и плавную заливку караоке. Фон,
            размытие и читаемость текста сохраняются.
          </div>
        </Alert>

        <div className="flex flex-col gap-2">
          <Label htmlFor="performance-mode-select">Режим производительности</Label>
          <Select
            value={state.mode}
            disabled={!state.loaded}
            onValueChange={(value) => setPerformanceMode(normalizePerformanceMode(value))}
          >
            <SelectTrigger id="performance-mode-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERFORMANCE_MODES.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {PERFORMANCE_MODE_LABELS[mode]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground text-xs">{statusText}</span>
        </div>
      </div>
    </ExpandableCard>
  );
}
