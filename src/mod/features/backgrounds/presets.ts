export type BackgroundPresetId =
  | "aurora"
  | "mesh"
  | "waves"
  | "particles"
  | "rain"
  | "rings"
  | "grid"
  | "matrix"
  | "nebula"
  | "lava"
  | "snow"
  | "bubbles"
  | "fireflies"
  | "comet"
  | "topo"
  | "prism";

export interface BackgroundPresetDefinition {
  id: BackgroundPresetId;
  name: string;
  description: string;
  /** CSS-превью для карточки в библиотеке. */
  preview: string;
}

export const BACKGROUND_PRESETS: readonly BackgroundPresetDefinition[] = [
  {
    id: "aurora",
    name: "Сияние",
    description: "Полярные волны и звёзды",
    preview:
      "radial-gradient(120% 80% at 20% 10%, #1b5cff55, transparent 60%), radial-gradient(120% 90% at 85% 20%, #b04dff66, transparent 60%), linear-gradient(160deg, #050914, #0b1830)",
  },
  {
    id: "mesh",
    name: "Неоновая дымка",
    description: "Плавные цветные пятна",
    preview:
      "radial-gradient(circle at 22% 30%, #ff4fd899, transparent 45%), radial-gradient(circle at 78% 28%, #2d9bff99, transparent 48%), radial-gradient(circle at 50% 85%, #7c4dffaa, transparent 52%), #0b0714",
  },
  {
    id: "waves",
    name: "Волны",
    description: "Глубокий океан и блики",
    preview:
      "linear-gradient(180deg, #07112b 0%, #16326b 52%, #2d6cdf 100%)",
  },
  {
    id: "particles",
    name: "Созвездия",
    description: "Плавающие частицы и линии",
    preview:
      "radial-gradient(circle at 30% 40%, #7ee8fa88, transparent 30%), radial-gradient(circle at 70% 60%, #eec0ff88, transparent 34%), linear-gradient(160deg, #060b18, #101b35)",
  },
  {
    id: "rain",
    name: "Неоновый дождь",
    description: "Струи и отражения на стекле",
    preview:
      "repeating-linear-gradient(115deg, #63e7ff22 0 2px, transparent 2px 14px), linear-gradient(160deg, #041318, #0a2630)",
  },
  {
    id: "rings",
    name: "Пульс",
    description: "Круги расходятся из центра",
    preview:
      "repeating-radial-gradient(circle at 50% 50%, #8b5cf688 0 2px, transparent 2px 18px), linear-gradient(160deg, #0a0820, #171343)",
  },
  {
    id: "grid",
    name: "Ретро-горизонт",
    description: "Сетка, закат и скорость",
    preview:
      "linear-gradient(180deg, #16082f 0%, #5b1d78 48%, #ff6a5e 58%, #12051f 58%, #12051f 100%)",
  },
  {
    id: "matrix",
    name: "Поток данных",
    description: "Падающие символы",
    preview:
      "repeating-linear-gradient(90deg, #00ff8818 0 2px, transparent 2px 16px), linear-gradient(160deg, #020806, #06170f)",
  },
  {
    id: "nebula",
    name: "Туманность",
    description: "Космическая дымка и звёзды",
    preview:
      "radial-gradient(circle at 28% 35%, #5b3df588, transparent 42%), radial-gradient(circle at 72% 62%, #c13df088, transparent 45%), radial-gradient(circle at 52% 18%, #35b6ff66, transparent 38%), linear-gradient(160deg, #05030f, #0b0a21)",
  },
  {
    id: "lava",
    name: "Лава-лампа",
    description: "Тёплые живые пузыри",
    preview:
      "radial-gradient(circle at 30% 35%, #ff7b1f99, transparent 42%), radial-gradient(circle at 70% 60%, #ff2d7a99, transparent 46%), radial-gradient(circle at 50% 85%, #6a1fff88, transparent 48%), linear-gradient(160deg, #160306, #2a0710)",
  },
  {
    id: "snow",
    name: "Снегопад",
    description: "Лёгкие хлопья в зимнем воздухе",
    preview:
      "radial-gradient(circle at 25% 25%, #ffffff55 0 2px, transparent 3px), radial-gradient(circle at 70% 45%, #ffffff44 0 2px, transparent 3px), radial-gradient(circle at 45% 75%, #ffffff55 0 2px, transparent 3px), linear-gradient(160deg, #071426, #1a3757)",
  },
  {
    id: "bubbles",
    name: "Пузыри",
    description: "Прозрачные сферы поднимаются вверх",
    preview:
      "radial-gradient(circle at 30% 30%, #9ff5ff66 0 10px, transparent 11px), radial-gradient(circle at 70% 55%, #b6a0ff55 0 14px, transparent 15px), linear-gradient(160deg, #04131f, #0d3540)",
  },
  {
    id: "fireflies",
    name: "Светлячки",
    description: "Тёплые искры в ночном лесу",
    preview:
      "radial-gradient(circle at 28% 45%, #ffe27a99, transparent 12%), radial-gradient(circle at 62% 35%, #c6ff6b88, transparent 10%), radial-gradient(circle at 78% 72%, #ffd15a88, transparent 12%), linear-gradient(160deg, #04100b, #0b1f17)",
  },
  {
    id: "comet",
    name: "Кометы",
    description: "Звёздный поток и падающие кометы",
    preview:
      "linear-gradient(135deg, transparent 42%, #b8e6ffaa 45%, transparent 47%), radial-gradient(circle at 25% 30%, #ffffff66 0 1.5px, transparent 2px), radial-gradient(circle at 72% 62%, #9fd8ff55 0 2px, transparent 3px), linear-gradient(160deg, #040718, #0c1338)",
  },
  {
    id: "topo",
    name: "Топография",
    description: "Живые контурные линии",
    preview:
      "repeating-linear-gradient(155deg, transparent 0 10px, #6fe7ff44 11px 12px, transparent 13px 22px), linear-gradient(160deg, #07111f, #10283d)",
  },
  {
    id: "prism",
    name: "Призма",
    description: "Вращающиеся лучи света",
    preview:
      "conic-gradient(from 210deg at 50% 50%, #ff4fd866, transparent 30deg, #2de2e666 100deg, transparent 140deg, #ffb34755 200deg, transparent 240deg, #7a5cff66 300deg, transparent 360deg), #06040f",
  },
] as const;

export function isBackgroundPresetId(value: unknown): value is BackgroundPresetId {
  return typeof value === "string" && BACKGROUND_PRESETS.some((preset) => preset.id === value);
}

export function getBackgroundPreset(id: string): BackgroundPresetDefinition | undefined {
  return BACKGROUND_PRESETS.find((preset) => preset.id === id);
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface Star {
  x: number;
  y: number;
  size: number;
  phase: number;
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hue: number;
}

interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
  hue: number;
}

interface MatrixColumn {
  y: number;
  speed: number;
  length: number;
  chars: string[];
}

interface RingState {
  born: number;
  hue: number;
}

interface Snowflake {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
}

interface Bubble {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  hue: number;
}

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
  size: number;
  hue: number;
}

export interface BackgroundPresetOptions {
  /** Целевая частота кадров: 60 или 120. На 60 Гц мониторе выше 60 не поднимется. */
  fps?: 60 | 120;
}

/**
 * Рисует выбранный анимированный фон на canvas и возвращает функцию очистки.
 * Анимация автоматически ставится на паузу, когда окно не в фокусе или скрыто,
 * и отключается при системном prefers-reduced-motion.
 */
export function mountBackgroundPreset(
  canvas: HTMLCanvasElement,
  presetId: BackgroundPresetId,
  options: BackgroundPresetOptions = {},
): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  const rng = createRng(0x51f15e + presetId.length * 7919);
  let width = 0;
  let height = 0;
  let disposed = false;
  let rafId = 0;
  const targetFps = options.fps === 120 ? 120 : 60;
  let nextFrameDue = 0;
  let lastTime = 0;
  let elapsed = 4.2;
  let active = !document.hidden && document.hasFocus();
  let prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const stars: Star[] = Array.from({ length: 90 }, () => ({
    x: rng(),
    y: rng(),
    size: 0.6 + rng() * 1.8,
    phase: rng() * Math.PI * 2,
    speed: 0.4 + rng() * 1.8,
  }));

  const particles: Particle[] = Array.from({ length: 72 }, () => ({
    x: rng(),
    y: rng(),
    vx: (rng() - 0.5) * 0.03,
    vy: (rng() - 0.5) * 0.03,
    size: 1 + rng() * 2.6,
    hue: 175 + rng() * 110,
  }));

  const drops: RainDrop[] = Array.from({ length: 140 }, () => ({
    x: rng() * 1.2,
    y: rng(),
    length: 0.05 + rng() * 0.16,
    speed: 0.35 + rng() * 0.9,
    alpha: 0.15 + rng() * 0.6,
    hue: rng() > 0.7 ? 315 : 190 + rng() * 35,
  }));

  const columns: MatrixColumn[] = Array.from({ length: 128 }, () => {
    const length = 8 + Math.floor(rng() * 18);
    return {
      y: rng(),
      speed: 0.25 + rng() * 0.75,
      length,
      chars: Array.from({ length }, () => ("01ABCDEF#%&"[(rng() * 11) | 0] ?? "0")),
    };
  });

  const rings: RingState[] = [];
  let nextRingAt = 0;

  const snowflakes: Snowflake[] = Array.from({ length: 170 }, () => ({
    x: rng(),
    y: rng(),
    size: 1 + rng() * 3.1,
    speed: 0.025 + rng() * 0.075,
    drift: 0.012 + rng() * 0.035,
    phase: rng() * Math.PI * 2,
    alpha: 0.28 + rng() * 0.6,
  }));

  const bubbles: Bubble[] = Array.from({ length: 48 }, () => ({
    x: rng(),
    y: rng(),
    size: 0.012 + rng() * 0.045,
    speed: 0.025 + rng() * 0.06,
    phase: rng() * Math.PI * 2,
    hue: 178 + rng() * 110,
  }));

  const fireflies: Firefly[] = Array.from({ length: 54 }, () => ({
    x: rng(),
    y: rng(),
    phase: rng() * Math.PI * 2,
    speed: 0.35 + rng() * 0.9,
    size: 1.4 + rng() * 2.2,
    hue: 38 + rng() * 36,
  }));

  const resize = () => {
    // Для превью в меню берём размер самого canvas, для полноэкранного фона он совпадает с окном.
    const cssWidth = Math.max(1, canvas.clientWidth || window.innerWidth);
    const cssHeight = Math.max(1, canvas.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = cssWidth * dpr;
    const targetH = cssHeight * dpr;
    const maxPixels = 2_100_000;
    const scale = Math.min(1, Math.sqrt(maxPixels / Math.max(1, targetW * targetH)));
    const nextWidth = Math.max(1, Math.round(targetW * scale));
    const nextHeight = Math.max(1, Math.round(targetH * scale));
    if (nextWidth === width && nextHeight === height) return false;
    width = nextWidth;
    height = nextHeight;
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = true;
    return true;
  };

  const drawAurora = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
    bg.addColorStop(0, "#040812");
    bg.addColorStop(0.55, "#08142b");
    bg.addColorStop(1, "#0d1224");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of stars) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * star.speed * 0.6 + star.phase));
      ctx.fillStyle = `rgba(210, 230, 255, ${twinkle * 0.55})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height * 0.72, star.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    const ribbons = [
      { y: 0.34, amp: 0.1, speed: 0.12, flow: 0.7, phase: 0, from: "#3cffc1", to: "#1d6cff", alpha: 0.34 },
      { y: 0.42, amp: 0.13, speed: 0.09, flow: 0.55, phase: 1.8, from: "#7d5cff", to: "#24d7ff", alpha: 0.3 },
      { y: 0.5, amp: 0.09, speed: 0.14, flow: 0.85, phase: 3.4, from: "#ff5bd0", to: "#6a5bff", alpha: 0.22 },
      { y: 0.6, amp: 0.15, speed: 0.07, flow: 0.42, phase: 5.1, from: "#42f5ff", to: "#8c4dff", alpha: 0.2 },
    ];

    for (const ribbon of ribbons) {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i <= 64; i += 1) {
        const x = (i / 64) * width;
        const nx = i / 64;
        const y =
          (ribbon.y +
            Math.sin(nx * Math.PI * ribbon.flow + t * ribbon.speed + ribbon.phase) * ribbon.amp +
            Math.sin(nx * Math.PI * ribbon.flow * 2.3 - t * ribbon.speed * 0.6) * ribbon.amp * 0.35) *
          height;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, (ribbon.y - ribbon.amp) * height, width, height);
      grad.addColorStop(0, ribbon.from);
      grad.addColorStop(0.55, ribbon.to);
      grad.addColorStop(1, "transparent");
      ctx.globalAlpha = ribbon.alpha;
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();

    const vignette = ctx.createLinearGradient(0, height * 0.6, 0, height);
    vignette.addColorStop(0, "rgba(2, 4, 12, 0)");
    vignette.addColorStop(1, "rgba(2, 4, 12, 0.58)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  };

  const drawMesh = (t: number) => {
    ctx.fillStyle = "#0a0612";
    ctx.fillRect(0, 0, width, height);

    const blobs = [
      { x: 0.22, y: 0.32, r: 0.5, color: "255, 79, 216", sx: 0.24, sy: 0.2, px: 0, py: 1.2 },
      { x: 0.78, y: 0.3, r: 0.55, color: "45, 155, 255", sx: 0.2, sy: 0.26, px: 2.1, py: 0.4 },
      { x: 0.52, y: 0.8, r: 0.58, color: "124, 77, 255", sx: 0.18, sy: 0.22, px: 4.2, py: 2.4 },
      { x: 0.15, y: 0.78, r: 0.38, color: "255, 159, 67", sx: 0.16, sy: 0.16, px: 1.4, py: 4.1 },
      { x: 0.88, y: 0.74, r: 0.4, color: "45, 226, 230", sx: 0.22, sy: 0.17, px: 3.2, py: 3.2 },
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const blob of blobs) {
      const cx = (blob.x + Math.sin(t * blob.sx + blob.px) * 0.11) * width;
      const cy = (blob.y + Math.cos(t * blob.sy + blob.py) * 0.12) * height;
      const radius = blob.r * Math.max(width, height);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(${blob.color}, 0.5)`);
      grad.addColorStop(0.45, `rgba(${blob.color}, 0.16)`);
      grad.addColorStop(1, `rgba(${blob.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    // Тонкая шумовая вуаль, чтобы градиенты не выглядели «пластиковыми».
    ctx.fillStyle = "rgba(5, 2, 12, 0.16)";
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1);
    }
  };

  const drawWaves = (t: number) => {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#050b20");
    sky.addColorStop(0.48, "#102356");
    sky.addColorStop(0.72, "#1b3f8f");
    sky.addColorStop(1, "#07142e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Луна и её отражение.
    const moonX = width * 0.76;
    const moonY = height * 0.24;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, height * 0.36);
    moonGlow.addColorStop(0, "rgba(180, 225, 255, 0.5)");
    moonGlow.addColorStop(0.25, "rgba(120, 190, 255, 0.16)");
    moonGlow.addColorStop(1, "rgba(120, 190, 255, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(225, 242, 255, 0.88)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, height * 0.052, 0, Math.PI * 2);
    ctx.fill();

    const layers = [
      { y: 0.55, amp: 0.055, freq: 1.3, speed: 0.42, color: "rgba(42, 111, 220, 0.55)", crest: "rgba(125, 211, 255, 0.5)" },
      { y: 0.63, amp: 0.07, freq: 1.05, speed: 0.58, color: "rgba(26, 72, 165, 0.72)", crest: "rgba(90, 174, 255, 0.42)" },
      { y: 0.72, amp: 0.085, freq: 0.85, speed: 0.74, color: "rgba(14, 42, 112, 0.86)", crest: "rgba(145, 196, 255, 0.32)" },
      { y: 0.82, amp: 0.06, freq: 1.45, speed: 0.92, color: "rgba(6, 20, 62, 0.95)", crest: "rgba(100, 160, 255, 0.22)" },
    ];

    for (const layer of layers) {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i <= 96; i += 1) {
        const nx = i / 96;
        const y =
          (layer.y +
            Math.sin(nx * Math.PI * layer.freq * 2 + t * layer.speed) * layer.amp +
            Math.sin(nx * Math.PI * layer.freq * 3.4 - t * layer.speed * 0.55) * layer.amp * 0.28) *
          height;
        ctx.lineTo(nx * width, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= 96; i += 1) {
        const nx = i / 96;
        const y =
          (layer.y +
            Math.sin(nx * Math.PI * layer.freq * 2 + t * layer.speed) * layer.amp +
            Math.sin(nx * Math.PI * layer.freq * 3.4 - t * layer.speed * 0.55) * layer.amp * 0.28) *
          height;
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(nx * width, y);
      }
      ctx.strokeStyle = layer.crest;
      ctx.lineWidth = Math.max(1, height * 0.0018);
      ctx.stroke();
    }

    // Блики на воде.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i += 1) {
      const x = ((Math.sin(i * 12.7 + t * 0.3) * 0.5 + 0.5) * 0.55 + 0.24) * width;
      const y = (0.6 + i * 0.015 + Math.sin(t * 0.7 + i) * 0.004) * height;
      const len = (0.015 + ((i * 37) % 10) * 0.003) * width;
      ctx.fillStyle = `rgba(185, 228, 255, ${0.08 + 0.12 * Math.abs(Math.sin(t * 0.9 + i))})`;
      ctx.beginPath();
      ctx.ellipse(x, y, len, Math.max(1, height * 0.0015), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawParticles = (t: number, dt: number) => {
    const bg = ctx.createRadialGradient(width * 0.3, height * 0.35, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
    bg.addColorStop(0, "#122447");
    bg.addColorStop(0.55, "#0a1327");
    bg.addColorStop(1, "#04070f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    for (const p of particles) {
      p.x = (p.x + p.vx * dt + 1) % 1;
      p.y = (p.y + p.vy * dt + 1) % 1;
    }
    const points = particles.map((p) => ({
      x: p.x * width,
      y: p.y * height,
      p,
      twinkle: 0.55 + 0.45 * Math.sin(t * 1.4 + p.hue),
    }));

    ctx.lineWidth = 1;
    for (let i = 0; i < points.length; i += 1) {
      const a = points[i];
      if (!a) continue;
      for (let j = i + 1; j < points.length; j += 1) {
        const b = points[j];
        if (!b) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const limit = Math.min(width, height) * 0.15;
        if (dist < limit) {
          ctx.strokeStyle = `hsla(${(a.p.hue + b.p.hue) / 2}, 90%, 75%, ${(1 - dist / limit) * 0.24})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const point of points) {
      const r = point.p.size * Math.max(1, width / 1400);
      const grad = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, r * 4.1);
      grad.addColorStop(0, `hsla(${point.p.hue}, 100%, 88%, ${0.8 * point.twinkle})`);
      grad.addColorStop(0.35, `hsla(${point.p.hue}, 95%, 70%, ${0.35 * point.twinkle})`);
      grad.addColorStop(1, `hsla(${point.p.hue}, 90%, 65%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(point.x, point.y, r * 4.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawRain = (t: number, dt: number) => {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#030d13");
    bg.addColorStop(0.55, "#071c24");
    bg.addColorStop(1, "#041218");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.5, height * 0.78, 0, width * 0.5, height * 0.78, Math.max(width, height) * 0.55);
    glow.addColorStop(0, "rgba(60, 220, 255, 0.2)");
    glow.addColorStop(0.5, "rgba(255, 74, 207, 0.08)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const drop of drops) {
      drop.y = (drop.y + drop.speed * dt) % 1.2;
      drop.x = (drop.x + drop.speed * dt * 0.07) % 1.2;
      const x = drop.x * width;
      const y = (drop.y - 0.1) * height;
      const len = drop.length * height;
      const grad = ctx.createLinearGradient(x, y, x - len * 0.28, y + len);
      grad.addColorStop(0, `hsla(${drop.hue}, 100%, 78%, 0)`);
      grad.addColorStop(0.5, `hsla(${drop.hue}, 100%, 78%, ${drop.alpha})`);
      grad.addColorStop(1, `hsla(${drop.hue}, 100%, 88%, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1, width * 0.0007);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.28, y + len);
      ctx.stroke();
    }
    ctx.restore();

    // Мягкая туманная дымка, медленно гуляющая по экрану.
    const mistX = width * (0.3 + Math.sin(t * 0.16) * 0.08);
    const mist = ctx.createLinearGradient(mistX - width * 0.25, 0, mistX + width * 0.25, 0);
    mist.addColorStop(0, "rgba(120, 240, 255, 0)");
    mist.addColorStop(0.5, "rgba(120, 240, 255, 0.06)");
    mist.addColorStop(1, "rgba(120, 240, 255, 0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, width, height * 0.72);
  };

  const drawRings = (t: number) => {
    const bg = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.7);
    bg.addColorStop(0, "#1a1650");
    bg.addColorStop(0.5, "#0c0a24");
    bg.addColorStop(1, "#050414");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const duration = 3.2;
    if (t >= nextRingAt) {
      rings.push({ born: t, hue: 210 + Math.sin(t * 0.4) * 90 + 90 });
      nextRingAt = t + duration * 0.42;
    }
    while (rings.length > 0 && t - (rings[0]?.born ?? 0) > duration) rings.shift();

    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxRadius = Math.hypot(width, height) * 0.54;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const ring of rings) {
      const progress = (t - ring.born) / duration;
      if (progress < 0 || progress > 1) continue;
      const radius = maxRadius * (0.08 + progress * 0.95);
      if (radius <= 0) continue;
      const alpha = (1 - progress) * 0.9;
      const hue = (ring.hue + progress * 60) % 360;
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.15);
      grad.addColorStop(0, `hsla(${hue}, 95%, 65%, 0)`);
      grad.addColorStop(0.55, `hsla(${hue}, 95%, 70%, ${alpha * 0.22})`);
      grad.addColorStop(1, `hsla(${hue}, 95%, 75%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.16, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `hsla(${hue}, 100%, 82%, ${alpha * 0.55})`;
      ctx.lineWidth = Math.max(1.2, width * 0.0016);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Медленно дышащее ядро.
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
    const coreRadius = Math.min(width, height) * (0.055 + pulse * 0.012);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRadius * 3);
    core.addColorStop(0, `rgba(255, 255, 255, ${0.85 + pulse * 0.15})`);
    core.addColorStop(0.25, `rgba(145, 160, 255, ${0.55})`);
    core.addColorStop(0.6, `rgba(120, 80, 255, ${0.18})`);
    core.addColorStop(1, "rgba(120, 80, 255, 0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, coreRadius * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawGrid = (t: number) => {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0d0520");
    sky.addColorStop(0.35, "#3c155f");
    sky.addColorStop(0.58, "#ff5f79");
    sky.addColorStop(0.59, "#1a0a30");
    sky.addColorStop(1, "#070311");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Звёзды в верхней части.
    ctx.fillStyle = "rgba(255, 225, 255, 0.6)";
    for (const star of stars.slice(0, 40)) {
      if (star.y > 0.38) continue;
      ctx.fillRect(star.x * width, star.y * height, 1.3, 1.3);
    }

    const horizon = height * 0.59;
    const sunX = width * 0.5;
    const sunY = horizon - height * 0.03;
    const sunRadius = height * 0.16;
    const sun = ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY + sunRadius);
    sun.addColorStop(0, "#fff1a8");
    sun.addColorStop(0.42, "#ffb347");
    sun.addColorStop(0.7, "#ff4e93");
    sun.addColorStop(1, "#8a2be2");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();

    // Горизонтальные полосы на солнце.
    ctx.fillStyle = "rgba(20, 7, 44, 0.92)";
    for (let i = 0; i < 6; i += 1) {
      const y = sunY - sunRadius * 0.1 + i * sunRadius * 0.18;
      ctx.fillRect(sunX - sunRadius, y, sunRadius * 2, sunRadius * (0.045 + i * 0.012));
    }

    const glow = ctx.createLinearGradient(0, horizon - 10, 0, horizon + height * 0.26);
    glow.addColorStop(0, "rgba(255, 72, 150, 0.34)");
    glow.addColorStop(1, "rgba(255, 72, 150, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizon - 8, width, height * 0.3);

    // Перспективная сетка.
    const gridColor = "rgba(118, 246, 255, 0.62)";
    const accent = "rgba(255, 100, 220, 0.68)";
    ctx.save();
    ctx.lineWidth = Math.max(1, width * 0.0009);
    const horizonCenter = { x: width * 0.5, y: horizon };
    const bottomY = height * 1.02;

    // Горизонтальные линии, бегущие к зрителю.
    const scroll = (t * 0.32) % 1;
    for (let i = 0; i < 15; i += 1) {
      const progress = (i + scroll) / 15;
      const y = horizon + Math.pow(progress, 2.15) * (bottomY - horizon);
      ctx.strokeStyle = progress > 0.72 ? accent : gridColor;
      ctx.globalAlpha = Math.min(1, 0.14 + progress * 0.95);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Вертикальные линии, сходящиеся в центре горизонта.
    const spread = width * 1.2;
    for (let i = -12; i <= 12; i += 1) {
      const xBottom = width * 0.5 + (i / 12) * spread;
      ctx.strokeStyle = Math.abs(i) % 8 === 0 ? accent : gridColor;
      ctx.globalAlpha = 0.48;
      ctx.beginPath();
      ctx.moveTo(horizonCenter.x, horizon);
      ctx.lineTo(xBottom, bottomY);
      ctx.stroke();
    }
    ctx.restore();

    // Тонкая линия горизонта.
    ctx.fillStyle = "rgba(255, 160, 230, 0.75)";
    ctx.fillRect(0, horizon - 1, width, 2);
  };

  const drawMatrix = (t: number, dt: number) => {
    ctx.fillStyle = "rgba(2, 8, 6, 0.32)";
    ctx.fillRect(0, 0, width, height);

    const colWidth = Math.max(18, width / 42);
    const count = Math.ceil(width / colWidth);
    ctx.font = `${Math.round(colWidth * 0.85)}px "Cascadia Mono", Consolas, monospace`;
    ctx.textBaseline = "top";

    const totalRows = Math.ceil(height / (colWidth * 1.04)) + 2;

    for (let i = 0; i < count; i += 1) {
      const column = columns[i % columns.length];
      if (!column) continue;
      column.y = (column.y + (column.speed * dt) / Math.max(6, totalRows * 0.16)) % 1;
      const headY = column.y * totalRows + column.length;

      for (let j = 0; j < column.length; j += 1) {
        const row = Math.floor(headY - j);
        if (row < 0 || row > totalRows) continue;
        const char = column.chars[(row + i + j * 3) % column.chars.length] ?? "0";
        const x = i * colWidth;
        const y = row * colWidth * 1.04;
        const intensity = 1 - j / column.length;
        if (j === 0) {
          ctx.fillStyle = "rgba(220, 255, 235, 0.92)";
        } else {
          ctx.fillStyle = `rgba(40, 255, 120, ${0.14 + intensity * 0.58})`;
        }
        ctx.fillText(char, x, y);
      }
    }

    // Падающие блики по низу и мягкая виньетка.
    const vignette = ctx.createLinearGradient(0, height * 0.72, 0, height);
    vignette.addColorStop(0, "rgba(1, 5, 4, 0)");
    vignette.addColorStop(1, "rgba(1, 5, 3, 0.58)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
    void t;
  };

  const drawNebula = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#04030d");
    bg.addColorStop(0.5, "#0b0924");
    bg.addColorStop(1, "#050416");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const clouds = [
      { x: 0.26, y: 0.36, r: 0.46, c: "95, 61, 245", sx: 0.11, sy: 0.09, ax: 0.08, ay: 0.06, p: 0.2 },
      { x: 0.76, y: 0.58, r: 0.5, c: "214, 61, 240", sx: 0.09, sy: 0.12, ax: 0.09, ay: 0.07, p: 1.7 },
      { x: 0.54, y: 0.2, r: 0.36, c: "53, 182, 255", sx: 0.13, sy: 0.08, ax: 0.07, ay: 0.05, p: 3.1 },
      { x: 0.4, y: 0.78, r: 0.34, c: "45, 226, 200", sx: 0.08, sy: 0.1, ax: 0.08, ay: 0.05, p: 4.6 },
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const cloud of clouds) {
      const cx = (cloud.x + Math.sin(t * cloud.sx + cloud.p) * cloud.ax) * width;
      const cy = (cloud.y + Math.cos(t * cloud.sy + cloud.p * 1.4) * cloud.ay) * height;
      const radius = cloud.r * Math.max(width, height);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(${cloud.c}, 0.34)`);
      grad.addColorStop(0.42, `rgba(${cloud.c}, 0.14)`);
      grad.addColorStop(1, `rgba(${cloud.c}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.translate(width * 0.5, height * 0.48);
    ctx.rotate(-0.48);
    const band = ctx.createLinearGradient(-width * 0.62, 0, width * 0.62, 0);
    band.addColorStop(0, "rgba(120, 110, 255, 0)");
    band.addColorStop(0.35, "rgba(120, 110, 255, 0.12)");
    band.addColorStop(0.55, "rgba(110, 215, 255, 0.14)");
    band.addColorStop(1, "rgba(110, 215, 255, 0)");
    ctx.fillStyle = band;
    ctx.fillRect(-width * 0.66, -height * 0.1, width * 1.32, height * 0.2);
    ctx.restore();

    for (const star of stars) {
      const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * star.speed * 0.55 + star.phase));
      ctx.fillStyle = `rgba(228, 237, 255, ${twinkle * 0.72})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawLava = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#15030a");
    bg.addColorStop(0.5, "#260712");
    bg.addColorStop(1, "#0d0208");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const blobs = [
      { x: 0.26, y: 0.44, r: 0.38, c: "255, 106, 31", sx: 0.14, sy: 0.1, ax: 0.1, ay: 0.12, p: 0 },
      { x: 0.7, y: 0.36, r: 0.4, c: "255, 45, 122", sx: 0.11, sy: 0.13, ax: 0.11, ay: 0.1, p: 1.8 },
      { x: 0.52, y: 0.78, r: 0.42, c: "122, 31, 255", sx: 0.09, sy: 0.11, ax: 0.1, ay: 0.08, p: 3.4 },
      { x: 0.18, y: 0.85, r: 0.28, c: "255, 178, 51", sx: 0.15, sy: 0.09, ax: 0.08, ay: 0.07, p: 5.1 },
      { x: 0.86, y: 0.8, r: 0.3, c: "255, 61, 92", sx: 0.1, sy: 0.14, ax: 0.06, ay: 0.08, p: 4.2 },
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const blob of blobs) {
      const cx = (blob.x + Math.sin(t * blob.sx + blob.p) * blob.ax) * width;
      const cy = (blob.y + Math.cos(t * blob.sy + blob.p * 1.3) * blob.ay) * height;
      const radius = blob.r * Math.max(width, height);
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
      grad.addColorStop(0, `rgba(${blob.c}, 0.5)`);
      grad.addColorStop(0.45, `rgba(${blob.c}, 0.2)`);
      grad.addColorStop(1, `rgba(${blob.c}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    const vignette = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.15, width * 0.5, height * 0.5, Math.max(width, height) * 0.7);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.55)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  };

  const drawSnow = (t: number, dt: number) => {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#071426");
    bg.addColorStop(0.55, "#163450");
    bg.addColorStop(1, "#0a1b2f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const moon = ctx.createRadialGradient(width * 0.78, height * 0.18, 0, width * 0.78, height * 0.18, height * 0.42);
    moon.addColorStop(0, "rgba(198, 230, 255, 0.28)");
    moon.addColorStop(0.35, "rgba(140, 196, 255, 0.09)");
    moon.addColorStop(1, "rgba(140, 196, 255, 0)");
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.max(1, height / 900);
    ctx.save();
    for (const flake of snowflakes) {
      flake.y = (flake.y + flake.speed * dt) % 1.04;
      const x = (flake.x + Math.sin(t * 0.65 + flake.phase) * flake.drift + 1) % 1;
      const y = flake.y * height;
      const radius = flake.size * scale;
      ctx.fillStyle = `rgba(235, 246, 255, ${flake.alpha})`;
      ctx.beginPath();
      ctx.arc(x * width, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const haze = ctx.createLinearGradient(0, height * 0.7, 0, height);
    haze.addColorStop(0, "rgba(210, 232, 255, 0)");
    haze.addColorStop(1, "rgba(210, 232, 255, 0.1)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, width, height);
  };

  const drawBubbles = (t: number, dt: number) => {
    const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
    bg.addColorStop(0, "#03111c");
    bg.addColorStop(0.55, "#082632");
    bg.addColorStop(1, "#04131f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.min(width, height);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const bubble of bubbles) {
      bubble.y -= bubble.speed * dt;
      if (bubble.y < -0.1) {
        bubble.y = 1.1;
        bubble.x = (bubble.x + 0.37) % 1;
      }
      const cx = (bubble.x + Math.sin(t * 0.8 + bubble.phase) * 0.018) * width;
      const cy = bubble.y * height;
      const radius = Math.max(4, bubble.size * scale);
      const grad = ctx.createRadialGradient(cx - radius * 0.32, cy - radius * 0.35, radius * 0.05, cx, cy, radius);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.2)");
      grad.addColorStop(0.5, `hsla(${bubble.hue}, 75%, 70%, 0.06)`);
      grad.addColorStop(0.88, `hsla(${bubble.hue}, 90%, 76%, 0.28)`);
      grad.addColorStop(1, `hsla(${bubble.hue}, 90%, 82%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `hsla(${bubble.hue}, 95%, 82%, 0.4)`;
      ctx.lineWidth = Math.max(1, radius * 0.045);
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.94, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.arc(cx - radius * 0.32, cy - radius * 0.36, Math.max(1, radius * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawFireflies = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#03100b");
    bg.addColorStop(0.55, "#0a1e16");
    bg.addColorStop(1, "#030b08");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.45, height * 0.6, 0, width * 0.45, height * 0.6, Math.max(width, height) * 0.55);
    glow.addColorStop(0, "rgba(96, 200, 138, 0.14)");
    glow.addColorStop(0.5, "rgba(64, 120, 90, 0.05)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.max(1, height / 900);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const fly of fireflies) {
      const x = (fly.x + Math.sin(t * fly.speed * 0.48 + fly.phase) * 0.075) * width;
      const y = (fly.y + Math.cos(t * fly.speed * 0.4 + fly.phase * 1.35) * 0.065) * height;
      const blink = 0.2 + 0.8 * Math.pow(Math.max(0, Math.sin(t * fly.speed * 1.55 + fly.phase)), 2);
      const radius = fly.size * scale;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 6.2);
      halo.addColorStop(0, `hsla(${fly.hue}, 100%, 82%, ${0.85 * blink})`);
      halo.addColorStop(0.22, `hsla(${fly.hue}, 95%, 65%, ${0.4 * blink})`);
      halo.addColorStop(1, `hsla(${fly.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, radius * 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${fly.hue}, 100%, 92%, ${0.9 * blink})`;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawComet = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, width * 0.3, height);
    bg.addColorStop(0, "#030515");
    bg.addColorStop(0.55, "#0b1033");
    bg.addColorStop(1, "#040513");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const milky = ctx.createLinearGradient(0, height, width, 0);
    milky.addColorStop(0, "rgba(90, 110, 255, 0)");
    milky.addColorStop(0.45, "rgba(90, 130, 255, 0.1)");
    milky.addColorStop(0.55, "rgba(170, 210, 255, 0.12)");
    milky.addColorStop(1, "rgba(170, 210, 255, 0)");
    ctx.fillStyle = milky;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const star of stars) {
      const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(t * star.speed * 0.5 + star.phase));
      ctx.fillStyle = `rgba(220, 235, 255, ${twinkle * 0.65})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.size * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 5; i += 1) {
      const cycle = 4.2 + i * 1.35;
      const progress = ((t + i * 1.9) % cycle) / cycle;
      if (progress > 0.65) continue;
      const p = progress / 0.65;
      const alpha = Math.sin(p * Math.PI);
      const headX = width * (1.08 - p * 1.12);
      const headY = height * (-0.06 + p * 0.88 + (i % 3) * 0.04);
      const len = Math.max(width, height) * (0.16 + (i % 3) * 0.035);
      const tailX = headX + len * 0.72;
      const tailY = headY - len * 0.34;
      const grad = ctx.createLinearGradient(headX, headY, tailX, tailY);
      grad.addColorStop(0, `rgba(230, 246, 255, ${0.9 * alpha})`);
      grad.addColorStop(0.25, `rgba(150, 210, 255, ${0.5 * alpha})`);
      grad.addColorStop(1, "rgba(150, 210, 255, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.2, height * 0.0024);
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      const headGlow = ctx.createRadialGradient(headX, headY, 0, headX, headY, height * 0.035);
      headGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * alpha})`);
      headGlow.addColorStop(0.3, `rgba(170, 220, 255, ${0.5 * alpha})`);
      headGlow.addColorStop(1, "rgba(170, 220, 255, 0)");
      ctx.fillStyle = headGlow;
      ctx.beginPath();
      ctx.arc(headX, headY, height * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawTopo = (t: number) => {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#06101c");
    bg.addColorStop(0.55, "#0b2233");
    bg.addColorStop(1, "#050d18");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const scale = Math.max(1, height / 900);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lineCount = 16;
    for (let i = 0; i < lineCount; i += 1) {
      const baseY = (0.04 + (i / lineCount) * 0.98) * height;
      const amp = (0.035 + (i % 4) * 0.012) * height;
      const hue = 182 + i * 8.5;
      const alpha = 0.14 + ((i % 3) / 3) * 0.16;
      ctx.beginPath();
      for (let j = 0; j <= 72; j += 1) {
        const nx = j / 72;
        const wave =
          Math.sin(nx * Math.PI * (1.25 + (i % 3) * 0.2) + t * (0.28 + (i % 5) * 0.04) + i * 0.4) * amp +
          Math.sin(nx * Math.PI * 2.7 - t * 0.18 + i * 0.82) * amp * 0.34;
        const x = nx * width;
        const y = baseY + wave;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `hsla(${hue}, 88%, 68%, ${alpha})`;
      ctx.lineWidth = Math.max(1, scale * (i % 3 === 0 ? 1.35 : 0.8));
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawPrism = (t: number) => {
    ctx.fillStyle = "#05040f";
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.46;
    const maxRadius = Math.hypot(width, height) * 0.62;
    const beams = 12;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < beams; i += 1) {
      const angle = t * 0.075 + (i / beams) * Math.PI * 2;
      const halfWidth = 0.08 + Math.sin(t * 0.32 + i * 0.9) * 0.025;
      const length = maxRadius * (0.82 + 0.16 * Math.sin(t * 0.25 + i * 1.7));
      const x1 = cx + Math.cos(angle - halfWidth) * length;
      const y1 = cy + Math.sin(angle - halfWidth) * length;
      const x2 = cx + Math.cos(angle + halfWidth) * length;
      const y2 = cy + Math.sin(angle + halfWidth) * length;
      const hue = (i * 31 + t * 9) % 360;
      const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
      grad.addColorStop(0, `hsla(${hue}, 95%, 70%, 0.3)`);
      grad.addColorStop(0.45, `hsla(${hue}, 92%, 62%, 0.12)`);
      grad.addColorStop(1, `hsla(${hue}, 90%, 60%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }

    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(width, height) * 0.22);
    core.addColorStop(0, "rgba(255, 255, 255, 0.85)");
    core.addColorStop(0.2, "rgba(175, 200, 255, 0.36)");
    core.addColorStop(0.6, "rgba(110, 90, 255, 0.08)");
    core.addColorStop(1, "rgba(110, 90, 255, 0)");
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(width, height) * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const renderPresetFrame = (t: number, dt: number) => {
    switch (presetId) {
      case "aurora":
        drawAurora(t);
        break;
      case "mesh":
        drawMesh(t);
        break;
      case "waves":
        drawWaves(t);
        break;
      case "particles":
        drawParticles(t, dt);
        break;
      case "rain":
        drawRain(t, dt);
        break;
      case "rings":
        drawRings(t);
        break;
      case "grid":
        drawGrid(t);
        break;
      case "matrix":
        drawMatrix(t, dt);
        break;
      case "nebula":
        drawNebula(t);
        break;
      case "lava":
        drawLava(t);
        break;
      case "snow":
        drawSnow(t, dt);
        break;
      case "bubbles":
        drawBubbles(t, dt);
        break;
      case "fireflies":
        drawFireflies(t);
        break;
      case "comet":
        drawComet(t);
        break;
      case "topo":
        drawTopo(t);
        break;
      case "prism":
        drawPrism(t);
        break;
    }
  };

  const scheduleFrame = () => {
    if (disposed || !active || prefersReducedMotion || rafId !== 0) return;
    rafId = window.requestAnimationFrame(drawFrame);
  };

  const stopFrameLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const drawFrame = (now: number) => {
    rafId = 0;
    if (disposed || !active || prefersReducedMotion) return;

    const frameInterval = 1000 / targetFps;
    if (nextFrameDue === 0) {
      nextFrameDue = now;
    }

    // Небольшой допуск, чтобы кадр 60 Гц монитора не пропускался из-за долей миллисекунды.
    if (now + 0.5 < nextFrameDue) {
      scheduleFrame();
      return;
    }

    // Копим фазу, а не измеряем интервал от последнего кадра: иначе погрешность
    // rAF накапливается и вместо 60/120 FPS получается 40/80.
    nextFrameDue += frameInterval;
    if (nextFrameDue < now - frameInterval) {
      nextFrameDue = now + frameInterval;
    }

    const deltaSeconds = lastTime > 0 ? Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
    lastTime = now;
    elapsed += deltaSeconds;

    renderPresetFrame(elapsed, deltaSeconds);
    scheduleFrame();
  };

  const onResize = () => {
    const changed = resize();
    if (!changed) return;
    if (prefersReducedMotion || !active) {
      drawStaticFrame();
    } else {
      renderPresetFrame(elapsed, 0);
    }
  };

  const drawStaticFrame = () => {
    // На паузе рисуем текущий момент, а не произвольное время: иначе кольца
    // «Пульса» могли родиться позже отрисовываемого кадра и дать отрицательный радиус.
    renderPresetFrame(elapsed, 0);
  };

  const syncActive = () => {
    const nextActive = !document.hidden && document.hasFocus();
    if (nextActive === active) return;
    active = nextActive;
    if (active && !prefersReducedMotion) {
      nextFrameDue = 0;
      lastTime = 0;
      scheduleFrame();
    } else {
      stopFrameLoop();
    }
  };

  resize();
  drawStaticFrame();

  if (active && !prefersReducedMotion) {
    scheduleFrame();
  }

  window.addEventListener("resize", onResize);
  const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
  resizeObserver?.observe(canvas);
  window.addEventListener("focus", syncActive);
  window.addEventListener("blur", syncActive);
  document.addEventListener("visibilitychange", syncActive);
  const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const onMotionChange = () => {
    prefersReducedMotion = reducedMotionQuery?.matches ?? false;
    if (prefersReducedMotion) {
      stopFrameLoop();
      drawStaticFrame();
    } else if (active) {
      nextFrameDue = 0;
      lastTime = 0;
      scheduleFrame();
    }
  };
  reducedMotionQuery?.addEventListener?.("change", onMotionChange);

  return () => {
    disposed = true;
    stopFrameLoop();
    resizeObserver?.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("focus", syncActive);
    window.removeEventListener("blur", syncActive);
    document.removeEventListener("visibilitychange", syncActive);
    reducedMotionQuery?.removeEventListener?.("change", onMotionChange);
  };
}
