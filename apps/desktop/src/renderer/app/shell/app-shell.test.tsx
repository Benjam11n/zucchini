// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";

import {
  IDLE_UPDATE_STATE,
  setUpdaterState,
} from "@/test/fixtures/updater-api-mock";

import { AppShell } from "./app-shell";

describe(AppShell, () => {
  it("shows the navigation, banner, page, and sidebar", () => {
    setUpdaterState(IDLE_UPDATE_STATE);
    render(
      <AppShell
        onTabChange={vi.fn()}
        rightSidebar="Sidebar"
        tab="today"
        topBanner="Banner"
      >
        Page
      </AppShell>
    );

    // One list for the desktop rail and one for narrow windows.
    for (const name of [
      "Today",
      "Focus",
      "Wind Down",
      "Insights",
      "History",
      "Settings",
    ]) {
      expect(screen.getAllByRole("tab", { name })).toHaveLength(2);
    }
    for (const text of ["Banner", "Page", "Sidebar"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });
});
