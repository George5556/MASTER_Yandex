import { useEffect, useState } from "react";
import { Disc3 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@ui/components/ui/button";
import { isVinylEnabled, setVinylEnabled, VINYL_STORAGE_KEY } from "~/mod/features/vinyl";

export function VinylToggle() {
  const [enabled, setEnabled] = useState(() => isVinylEnabled());

  useEffect(() => {
    let mounted = true;

    void Promise.resolve(window.yandexMusicMod.getStorageValue(VINYL_STORAGE_KEY))
      .then((value) => {
        if (mounted) setEnabled(value !== false);
      })
      .catch(() => {});

    const off = window.yandexMusicMod.onStorageChanged((key: string, value: unknown) => {
      if (key === VINYL_STORAGE_KEY) setEnabled(value !== false);
    }) as unknown;

    return () => {
      mounted = false;
      if (typeof off === "function") (off as () => void)();
    };
  }, []);

  const handleToggle = () => {
    const next = !enabled;
    setVinylEnabled(next);
    setEnabled(next);
    toast(next ? "Винил включён" : "Винил выключен");
  };

  return (
    <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-md border bg-secondary/20 px-3 py-2 shadow-sm">
      <div className="flex min-w-0 items-center gap-2">
        <Disc3 className="h-4 w-4 shrink-0" />
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="text-foreground text-sm font-medium">Винил в плеере</span>
          <span className="text-muted-foreground text-xs">
            {enabled ? "Обложка крутится как пластинка" : "Выключен — обычная обложка"}
          </span>
        </div>
      </div>
      <Button variant={enabled ? "outline" : "default"} size="sm" onClick={handleToggle}>
        {enabled ? "Выключить" : "Включить"}
      </Button>
    </div>
  );
}
