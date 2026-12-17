import { bootstrapCore } from "~/mod/core";
import { initFetchInterceptor } from "~/mod/features/utils";
import { initLyrics } from "./features/lyrics";
import { initBackgroundSettings, initBackgrounds } from "./features/backgrounds";
import { initLiveVisuals, initVisualSettings } from "./features/live-visuals";

// ErrorBooster из Яндекс Музыки при заблокированных запросах бесконечно
// ретраится и засыпает лог ошибками. Отключаем его до инициализации.
(window as unknown as { initErrorBooster?: () => void }).initErrorBooster = () => {};

// Когда окно не в фокусе, тяжёлые анимации (аврора, частицы, караоке) не нужны.
// Это сильно снижает нагрузку на GPU, если приложение просто висит на фоне.
const syncWindowFocusClass = () => {
  document.documentElement.classList.toggle("mod-window-blurred", !document.hasFocus());
};

window.addEventListener("focus", syncWindowFocusClass);
window.addEventListener("blur", syncWindowFocusClass);
document.addEventListener("visibilitychange", syncWindowFocusClass);
syncWindowFocusClass();

// Новое ядро Mod 6: реестр функций, настройки, команды и диагностика.
// Запускается до тяжёлых эффектов, чтобы безопасный режим успел примениться.
const core = bootstrapCore();

// Инициализация мода utils для перехвата запросов к yandex api
core.features.run("fetch-interceptor", initFetchInterceptor);

// Инициализация текстов песен (LRCLib + свои тексты)
core.features.run("lyrics", initLyrics);

// Настройки живых эффектов нужны раньше фонов: от них зависит прозрачность панелей
core.features.run("live-visuals", initVisualSettings);

// Инициализация пользовательских фонов интерфейса
core.features.run("backgrounds", initBackgroundSettings);
if (core.isSafeMode()) {
  core.features.mark("backgrounds", "lite");
  core.features.mark("live-visuals", "lite");
} else {
  core.features.run("backgrounds", initBackgrounds);
  // Живой фон из обложки, свечение плеера и текст на фоне
  core.features.run("live-visuals", initLiveVisuals);
}

// Инициализация мода на разблокировку плюса
import "./features/plus-unlocker";

// Инициализация интерфейса мода
import "./features/ui/index";

// Инициализация мода на изменение шрифта
import "./features/font-changer";

// Инициализация мода на изменение размера интерфейса
import "./features/scale-changer";

// Инициализация мода на кастомные темы
import "./features/custom-themes";

// Инициализация мода на режим разработчика
import "./features/devtools";

// Инициализация мода авто-выбора качества
import "./features/auto-best-quality";

// Инициализация renderer части мода discordRPC
import "./features/discord-RPC/discordRPC";

// Инициализация settings
import "./features/settings";

// Инициализация мода для переопределения экспериментов
import "./features/experiments-toggle";
