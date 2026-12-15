import catSpin from "@ui/assets/cat/cat-spin.png?inline";

// 24 кадра по 64px, собранные из 3D-модели Sculta.
// При открытии меню компонент монтируется заново, поэтому анимация стартует с первого кадра.
const FRAME_SIZE = 56;
const FRAMES = 24;
const DURATION = "2.4s";

export function MascotCat({ className = "" }: { className?: string }) {
  return (
    <>
      <style>{MASCOT_CAT_STYLE}</style>
      <div
        role="img"
        aria-label="Маскот мода — низкополигональный кот"
        className={`mod-cat-spin shrink-0 rounded-full border-2 border-[var(--ym-outline-color-primary-disabled)] shadow-lg shadow-black/40 ${className}`}
        style={{
          width: FRAME_SIZE,
          height: FRAME_SIZE,
          backgroundImage: `url(${catSpin})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${FRAME_SIZE * FRAMES}px ${FRAME_SIZE}px`,
          animation: `mod-cat-spin ${DURATION} steps(${FRAMES}) infinite`,
        }}
      />
    </>
  );
}

export const MASCOT_CAT_STYLE = `
  @keyframes mod-cat-spin {
    from { background-position: 0 0; }
    to { background-position: -${FRAME_SIZE * FRAMES}px 0; }
  }

  @media (prefers-reduced-motion: reduce) {
    .mod-cat-spin {
      animation: none !important;
    }
  }
`;
