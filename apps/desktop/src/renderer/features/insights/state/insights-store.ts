import { create } from "zustand";

import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import type {
  InsightsDashboard,
  InsightsRangeDays,
} from "@/shared/domain/insights";

interface InsightsStoreState {
  dashboard: InsightsDashboard | null;
  error: string | null;
  rangeDays: InsightsRangeDays;
}

export const useInsightsStore = create<InsightsStoreState>()(() => ({
  dashboard: null,
  error: null,
  rangeDays: 30,
}));

export async function loadInsights(
  rangeDays = useInsightsStore.getState().rangeDays
): Promise<void> {
  useInsightsStore.setState({ rangeDays });

  try {
    const dashboard = await window.desktop.query({
      payload: { rangeDays },
      type: "insights.dashboard",
    });
    if (useInsightsStore.getState().rangeDays === rangeDays) {
      useInsightsStore.setState({ dashboard, error: null });
    }
  } catch (error) {
    useInsightsStore.setState({ error: getErrorMessage(error) });
  }
}
