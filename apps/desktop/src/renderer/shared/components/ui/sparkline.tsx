import { cn } from "@/renderer/shared/lib/class-names";

const WIDTH = 180;
const HEIGHT = 44;

interface SparklineProps {
  className?: string;
  /** Percentages, oldest first. */
  points: number[];
}

export function Sparkline({ className, points }: SparklineProps) {
  // A single point becomes a flat line.
  const linePoints = points.length === 1 ? [...points, ...points] : points;

  return (
    <svg
      aria-hidden="true"
      className={cn("h-12 w-full overflow-visible", className)}
      preserveAspectRatio="none"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
    >
      <polyline
        fill="none"
        points={linePoints
          .map(
            (point, index) =>
              `${(index / (linePoints.length - 1)) * WIDTH},${HEIGHT * (1 - point / 100)}`
          )
          .join(" ")}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}
