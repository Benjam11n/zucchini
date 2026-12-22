import { WeeklyReviewChartCard } from "@/renderer/features/weekly-review/components/weekly-review-chart-card/weekly-review-chart-card";
import { Tooltip } from "@/renderer/shared/components/ui/tooltip";
import { formatDateKey } from "@/shared/domain/date-format";
import type { WeeklyReviewTrendPoint } from "@/shared/domain/weekly-review";

const WIDTH = 640;
const HEIGHT = 240;
const PLOT = { bottom: 210, left: 44, right: 596, top: 10 };
const COMPLETION_COLOR = "var(--color-chart-2)";
const FOCUS_COLOR = "var(--color-chart-4)";

const getY = (share: number) => PLOT.bottom - share * (PLOT.bottom - PLOT.top);

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="h-1.5 w-5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

export function WeeklyReviewTrendChart({
  trend,
}: {
  trend: WeeklyReviewTrendPoint[];
}) {
  const maxFocusMinutes = Math.max(
    1,
    ...trend.map(({ focusMinutes }) => focusMinutes)
  );
  const columnWidth = (PLOT.right - PLOT.left) / trend.length;
  const weeks = trend.map((week, index) => ({
    ...week,
    completionY: getY(week.completionRate / 100),
    focusY: getY(week.focusMinutes / maxFocusMinutes),
    x: PLOT.left + columnWidth * (index + 0.5),
  }));

  return (
    <WeeklyReviewChartCard
      action={
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <LegendItem color={COMPLETION_COLOR} label="Weekly completion" />
          <LegendItem color={FOCUS_COLOR} label="Focus minutes" />
        </div>
      }
      title="Trend line"
    >
      <svg
        aria-label="Weekly completion and focus minutes"
        className="w-full text-xs text-muted-foreground"
        fill="currentColor"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        {[0, 0.5, 1].map((share) => (
          <g dominantBaseline="middle" key={share}>
            <line
              stroke="var(--border)"
              strokeDasharray="3 3"
              x1={PLOT.left}
              x2={PLOT.right}
              y1={getY(share)}
              y2={getY(share)}
            />
            <text textAnchor="end" x={PLOT.left - 8} y={getY(share)}>
              {share * 100}%
            </text>
            <text x={PLOT.right + 8} y={getY(share)}>
              {Math.round(share * maxFocusMinutes)}
            </text>
          </g>
        ))}

        <g fill="none" strokeLinejoin="round" strokeWidth={3}>
          <polyline
            points={weeks.map(({ focusY, x }) => `${x},${focusY}`).join(" ")}
            stroke={FOCUS_COLOR}
          />
          <polyline
            points={weeks
              .map(({ completionY, x }) => `${x},${completionY}`)
              .join(" ")}
            stroke={COMPLETION_COLOR}
          />
        </g>

        {weeks.map((week) => {
          const description = `${week.label}: ${week.completionRate}% completion, ${week.focusMinutes} focus minutes`;

          return (
            <Tooltip content={description} key={week.weekStart}>
              <g
                aria-label={description}
                className="outline-none focus-visible:stroke-ring"
                role="img"
                // Shows the tooltip to keyboard users.
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
              >
                <rect
                  fill="transparent"
                  height={PLOT.bottom - PLOT.top}
                  stroke="none"
                  width={columnWidth}
                  x={week.x - columnWidth / 2}
                  y={PLOT.top}
                />
                <circle cx={week.x} cy={week.focusY} fill={FOCUS_COLOR} r={4} />
                <circle
                  cx={week.x}
                  cy={week.completionY}
                  fill={COMPLETION_COLOR}
                  r={4}
                />
              </g>
            </Tooltip>
          );
        })}

        {weeks.map(({ weekStart, x }) => (
          <text key={weekStart} textAnchor="middle" x={x} y={HEIGHT - 8}>
            {formatDateKey(weekStart, "shortDate")}
          </text>
        ))}
      </svg>
    </WeeklyReviewChartCard>
  );
}
