export type BackgroundPresetId =
  | "aurora"
  | "mesh"
  | "waves"
  | "particles"
  | "rain"
  | "rings"
  | "grid"
  | "matrix";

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

/**
 * Рисует выбранный анимированный фон на canvas и возвращает функцию очистки.
 * Анимация автоматически ставится на паузу, когда окно не в фокусе или скрыто,
 * и отключается при системном prefers-reduced-motion.
 */
export function mountBackgroundPreset(canvas: HTMLCanvasElement, presetId: BackgroundPresetId): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  const rng = createRng(0x51f15e + presetId.length * 7919);
  let width = 0;
  let height = 0;
  let disposed = false;
  let rafId = 0;
  let lastFrame = 0;
  let lastTime = 0;
  let active = !document.hidden && document.hasFocus();
  let startedAt = performance.now();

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

  const resize = () => {
    const cssWidth = Math.max(1, window.innerWidth);
    const cssHeight = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = cssWidth * dpr;
    const targetH = cssHeight * dpr;
    const maxPixels = 2_100_000;
    const scale = Math.min(1, Math.sqrt(maxPixels / Math.max(1, targetW * targetH)));
    width = Math.max(320, Math.round(targetW * scale));
    height = Math.max(180, Math.round(targetH * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = true;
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

  const drawParticles = (t: number) => {
    const bg = ctx.createRadialGradient(width * 0.3, height * 0.35, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.8);
    bg.addColorStop(0, "#122447");
    bg.addColorStop(0.55, "#0a1327");
    bg.addColorStop(1, "#04070f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const dt = 1 / 30;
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

  const drawRain = (t: number) => {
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

    const dt = 1 / 30;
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
      const radius = maxRadius * (0.08 + progress * 0.95);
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

  const drawMatrix = (t: number) => {
    ctx.fillStyle = "rgba(2, 8, 6, 0.32)";
    ctx.fillRect(0, 0, width, height);

    const colWidth = Math.max(18, width / 42);
    const count = Math.ceil(width / colWidth);
    ctx.font = `${Math.round(colWidth * 0.85)}px "Cascadia Mono", Consolas, monospace`;
    ctx.textBaseline = "top";

    const totalRows = Math.ceil(height / (colWidth * 1.04)) + 2;
    const dt = 1 / 30;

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

  const drawFrame = (now: number) => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(drawFrame);

    if (!active) return;

    const fpsInterval = 1000 / 30;
    if (now - lastFrame < fpsInterval) return;
    lastFrame = now;
    const t = (now - startedAt) / 1000;
    lastTime = now;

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
        drawParticles(t);
        break;
      case "rain":
        drawRain(t);
        break;
      case "rings":
        drawRings(t);
        break;
      case "grid":
        drawGrid(t);
        break;
      case "matrix":
        drawMatrix(t);
        break;
    }
  };

  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const onResize = () => {
    resize();
    if (prefersReducedMotion) {
      drawStaticFrame();
    }
  };

  const drawStaticFrame = () => {
    const previousActive = active;
    active = true;
    lastFrame = 0;
    startedAt = performance.now() - 4200;
    switch (presetId) {
      case "aurora":
        drawAurora(4.2);
        break;
      case "mesh":
        drawMesh(4.2);
        break;
      case "waves":
        drawWaves(4.2);
        break;
      case "particles":
        drawParticles(4.2);
        break;
      case "rain":
        drawRain(4.2);
        break;
      case "rings":
        drawRings(4.2);
        break;
      case "grid":
        drawGrid(4.2);
        break;
      case "matrix":
        drawMatrix(4.2);
        break;
    }
    active = previousActive;
    void lastTime;
  };

  const syncActive = () => {
    active = !document.hidden && document.hasFocus();
    lastFrame = 0;
    lastTime = performance.now();
  };

  resize();
  drawStaticFrame();

  if (!prefersReducedMotion) {
    rafId = window.requestAnimationFrame(drawFrame);
  }

  window.addEventListener("resize", onResize);
  window.addEventListener("focus", syncActive);
  window.addEventListener("blur", syncActive);
  document.addEventListener("visibilitychange", syncActive);
  const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const onMotionChange = () => {
    if (reducedMotionQuery?.matches) {
      window.cancelAnimationFrame(rafId);
      drawStaticFrame();
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  };
  reducedMotionQuery?.addEventListener?.("change", onMotionChange);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("focus", syncActive);
    window.removeEventListener("blur", syncActive);
    document.removeEventListener("visibilitychange", syncActive);
    reducedMotionQuery?.removeEventListener?.("change", onMotionChange);
  };
}
