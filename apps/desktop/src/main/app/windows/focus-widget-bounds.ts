import { screen } from "electron";
import type { Rectangle } from "electron";

const DEFAULT_HEIGHT = 48;
const DEFAULT_WIDTH = 188;
const MARGIN = 12;

export function getDefaultFocusWidgetBounds(): Rectangle {
  const { workArea } = screen.getPrimaryDisplay();

  return {
    height: DEFAULT_HEIGHT,
    width: DEFAULT_WIDTH,
    x: workArea.x + workArea.width - DEFAULT_WIDTH - MARGIN,
    y: workArea.y + MARGIN,
  };
}

export function clampFocusWidgetBounds(bounds: Rectangle): Rectangle {
  const { workArea } = screen.getDisplayMatching(bounds);
  const minX = workArea.x + MARGIN;
  const minY = workArea.y + MARGIN;
  const maxX = workArea.x + workArea.width - bounds.width - MARGIN;
  const maxY = workArea.y + workArea.height - bounds.height - MARGIN;

  return {
    ...bounds,
    x: Math.max(minX, Math.min(bounds.x, maxX)),
    y: Math.max(minY, Math.min(bounds.y, maxY)),
  };
}
