import type { CSSProperties, ReactNode } from "react";

const BRAND_GREEN = "rgb(1, 245, 118)"; // same green as the logo

interface GradientBarsProps {
  numBars?: number;
  gradientFrom?: string;
  gradientTo?: string;
  animationDuration?: number;
  className?: string;
}

// Bars are tall at the edges and short in the middle, so the center stays readable.
function barHeight(index: number, total: number) {
  const position = index / (total - 1);
  const distanceFromCenter = Math.abs(position - 0.5);
  const minHeight = 30;
  const maxHeight = 100;
  return (
    minHeight + (maxHeight - minHeight) * Math.pow(distanceFromCenter * 2, 1.2)
  );
}

export function GradientBars({
  numBars = 15,
  gradientFrom = BRAND_GREEN,
  gradientTo = "transparent",
  animationDuration = 2,
  className = "",
}: GradientBarsProps) {
  return (
    <>
      <style>{`
        @keyframes pulseBar {
          0% { transform: scaleY(var(--initial-scale)); }
          100% { transform: scaleY(calc(var(--initial-scale) * 0.7)); }
        }
      `}</style>

      <div className={`absolute inset-0 z-0 overflow-hidden ${className}`}>
        <div
          className="flex h-full w-full"
          style={{ transform: "translateZ(0)" }}
        >
          {Array.from({ length: numBars }).map((_, index) => {
            const scale = barHeight(index, numBars) / 100;
            // CSSProperties has no type for custom properties, so the variable needs a cast
            const style = {
              flex: `1 0 calc(100% / ${numBars})`,
              maxWidth: `calc(100% / ${numBars})`,
              height: "100%",
              background: `linear-gradient(to top, ${gradientFrom}, ${gradientTo})`,
              transform: `scaleY(${scale})`,
              transformOrigin: "bottom",
              animation: `pulseBar ${animationDuration}s ease-in-out infinite alternate`,
              animationDelay: `${index * 0.1}s`,
              "--initial-scale": scale,
            } as CSSProperties;
            return <div key={index} style={style} />;
          })}
        </div>
      </div>
    </>
  );
}

interface GradientBarsBackgroundProps extends GradientBarsProps {
  backgroundColor?: string;
  children?: ReactNode;
}

// A full screen section with the bars behind its content.
export default function GradientBarsBackground({
  numBars = 7,
  backgroundColor = "rgb(10, 10, 10)",
  children,
  ...bars
}: GradientBarsBackgroundProps) {
  return (
    <section
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor }}
    >
      <GradientBars numBars={numBars} {...bars} />
      {children && (
        <div className="relative z-10 flex h-full w-full items-center justify-center px-4">
          {children}
        </div>
      )}
    </section>
  );
}
