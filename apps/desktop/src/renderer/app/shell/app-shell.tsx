import type { ReactNode } from "react";

import { AppNav } from "@/renderer/app/shell/app-nav";
import { UpdateToast } from "@/renderer/app/shell/update-toast";
import type { AppTab } from "@/renderer/app/state/app-store";
import { Tabs, TabsContent } from "@/renderer/shared/components/ui/tabs";

interface AppShellProps {
  children: ReactNode;
  rightSidebar?: ReactNode;
  tab: AppTab;
  topBanner?: ReactNode;
  onTabChange: (tab: AppTab) => void;
}

export function AppShell({
  children,
  rightSidebar,
  tab,
  topBanner,
  onTabChange,
}: AppShellProps) {
  const contentGridClassName = rightSidebar
    ? "lg:grid-cols-[72px_minmax(0,1fr)_280px] xl:grid-cols-[96px_minmax(0,1fr)_340px]"
    : "lg:grid-cols-[72px_minmax(0,1fr)] xl:grid-cols-[96px_minmax(0,1fr)]";
  const contentWidthClassName =
    tab === "insights" ? "max-w-6xl" : "max-w-2xl xl:max-w-3xl";

  return (
    <main className="min-h-screen bg-background text-foreground">
      <UpdateToast />
      <div
        className={`grid min-h-screen w-full max-w-full grid-rows-[auto_1fr] lg:grid-rows-1 ${contentGridClassName}`}
      >
        <Tabs
          className="contents"
          onValueChange={(value) => onTabChange(value as AppTab)}
          value={tab}
        >
          <AppNav />

          <section className="min-w-0 max-w-full overflow-x-hidden px-4 py-6 sm:px-6 lg:px-4 lg:py-8 xl:px-8">
            <div className={`mx-auto min-w-0 w-full ${contentWidthClassName}`}>
              {topBanner}
              <TabsContent className="mt-0 min-w-0" forceMount value={tab}>
                <div
                  className="min-w-0 duration-300 ease-out animate-in fade-in-0 motion-safe:slide-in-from-bottom-3"
                  key={tab}
                >
                  {children}
                </div>
              </TabsContent>
            </div>
          </section>
          {rightSidebar ? (
            <aside className="hidden min-w-0 border-l border-border/70 bg-card px-4 py-8 lg:block xl:px-5">
              <div className="sticky top-8">{rightSidebar}</div>
            </aside>
          ) : null}
        </Tabs>
      </div>
    </main>
  );
}
