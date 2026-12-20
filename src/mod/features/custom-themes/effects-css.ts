import { CUSTOM_THEME_LIMITS, normalizeThemeNumber, type CustomThemeEffects } from "./settings";

// Blur alone has nothing to reveal behind opaque surfaces, so while it is enabled
// theme surfaces get a modest glass alpha even if the opacity slider is at 100%.
const BLUR_SURFACE_ALPHA_CAP = 82;

// Навбар и NavbarDesktop сюда не входят: backdrop-filter создаёт stacking context
// на предке профиля, и открытое меню профиля уходит под контент страницы.
// VIBE_PLAYERBAR тоже исключён — на странице «Моей волны» это огромная область,
// размытие которой сильно тормозит отрисовку.
const CHROME_SELECTORS = ['[data-test-id="PLAYERBAR_DESKTOP"]', '[class*="StickyHeader_container"]'];

const ROUNDING_SELECTORS = ['section[data-test-id="PLAYERBAR_DESKTOP"]', 'section[data-test-id="VIBE_PLAYERBAR"]'];

export function buildCustomThemeEffectsCss(
  effects: CustomThemeEffects & { playerColorsReplaceEnabled: boolean },
): string {
  const opacity = normalizeThemeNumber(effects.opacity, CUSTOM_THEME_LIMITS.opacity);
  const blur = normalizeThemeNumber(effects.blur, CUSTOM_THEME_LIMITS.blur);
  const rounding = normalizeThemeNumber(effects.rounding, CUSTOM_THEME_LIMITS.rounding);

  const surfaceOpacity = blur > 0 ? Math.min(opacity, BLUR_SURFACE_ALPHA_CAP) : opacity;
  const parts: string[] = [];

  if (surfaceOpacity < 100) {
    parts.push(`
      .ym-dark-theme {
        --ym-background-color-primary-enabled-basic: color-mix(in srgb, var(--yandexMusicModPalette-50) ${surfaceOpacity}%, transparent) !important;
        --ym-background-color-primary-enabled-popover: color-mix(in srgb, var(--yandexMusicModPalette-100) ${surfaceOpacity}%, transparent) !important;
        --ym-background-color-primary-enabled-content: color-mix(in srgb, var(--yandexMusicModPalette-100) ${surfaceOpacity}%, transparent) !important;
      }
      .ym-light-theme {
        --ym-background-color-primary-enabled-basic: color-mix(in srgb, var(--yandexMusicModPalette-light-50) ${surfaceOpacity}%, transparent) !important;
        --ym-background-color-primary-enabled-popover: color-mix(in srgb, var(--yandexMusicModPalette-light-100) ${surfaceOpacity}%, transparent) !important;
        --ym-background-color-primary-enabled-content: color-mix(in srgb, var(--yandexMusicModPalette-light-100) ${surfaceOpacity}%, transparent) !important;
      }
    `);

    if (effects.playerColorsReplaceEnabled) {
      parts.push(`
        .ym-dark-theme section[data-test-id="PLAYERBAR_DESKTOP"],
        .ym-dark-theme div[data-test-id="FULLSCREEN_PLAYER_MODAL"] {
          --player-average-color-background: color-mix(in srgb, var(--yandexMusicModPalette-200) ${surfaceOpacity}%, transparent) !important;
        }
        .ym-light-theme section[data-test-id="PLAYERBAR_DESKTOP"],
        .ym-light-theme div[data-test-id="FULLSCREEN_PLAYER_MODAL"] {
          --player-average-color-background: color-mix(in srgb, var(--yandexMusicModPalette-700) ${surfaceOpacity}%, transparent) !important;
        }
        .ym-dark-theme div[class*="_averageColorBackground__"] {
          background: linear-gradient(color-mix(in srgb, var(--yandexMusicModPalette-200) ${surfaceOpacity}%, transparent) 0, transparent 100%) !important;
        }
        .ym-light-theme div[class*="_averageColorBackground__"] {
          background: linear-gradient(color-mix(in srgb, var(--yandexMusicModPalette-light-300) ${surfaceOpacity}%, transparent) 0, transparent 100%) !important;
        }
      `);
    }
  }

  if (blur > 0) {
    parts.push(`
      ${CHROME_SELECTORS.join(",\n      ")} {
        backdrop-filter: blur(${blur}px) saturate(1.35) !important;
        -webkit-backdrop-filter: blur(${blur}px) saturate(1.35) !important;
      }
      [class*="Navbar_root"]::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -1;
        pointer-events: none;
        border-radius: inherit;
        backdrop-filter: blur(${blur}px) saturate(1.35) !important;
        -webkit-backdrop-filter: blur(${blur}px) saturate(1.35) !important;
      }
    `);
  }

  if (rounding > 0) {
    parts.push(`
      ${ROUNDING_SELECTORS.join(",\n      ")} {
        border-radius: ${rounding}px !important;
      }
    `);
  }

  return parts.join("\n");
}
