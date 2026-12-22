import {
  BarChart3,
  Brain,
  CalendarDays,
  CircleHelp,
  MoonStar,
  Settings2,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { FeatureHighlightsDialog } from "@/renderer/app/shell/feature-highlights-dialog";
import type { AppTab } from "@/renderer/app/state/app-store";
import { MASCOTS } from "@/renderer/assets/mascots";
import { Button } from "@/renderer/shared/components/ui/button";
import { TabsList, TabsTrigger } from "@/renderer/shared/components/ui/tabs";

const TABS: { icon: LucideIcon; label: string; value: AppTab }[] = [
  { icon: CalendarDays, label: "Today", value: "today" },
  { icon: Timer, label: "Focus", value: "focus" },
  { icon: MoonStar, label: "Wind Down", value: "windDown" },
  { icon: Brain, label: "Insights", value: "insights" },
  { icon: BarChart3, label: "History", value: "history" },
  { icon: Settings2, label: "Settings", value: "settings" },
];

export function AppNav() {
  return (
    <aside className="flex border-b border-border/70 bg-card px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:border-r lg:border-b-0 lg:px-2 lg:py-6 xl:px-3">
      <div className="flex w-full items-center gap-3 lg:w-auto lg:flex-col lg:items-center lg:gap-6">
        <div className="hidden lg:flex lg:flex-col lg:items-center lg:gap-1 lg:text-center">
          <img
            alt="Zucchini logo"
            className="size-12 rounded object-contain"
            src={MASCOTS.icon}
          />
          <span className="text-sm font-black tracking-tight text-foreground">
            Zucchini
          </span>
        </div>

        <TabsList className="hidden flex-col gap-2 rounded-none bg-transparent p-0 lg:flex">
          {TABS.map(({ icon: Icon, label, value }) => (
            <TabsTrigger
              aria-label={label}
              className="size-14 border-border/70 bg-transparent p-0 data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              key={value}
              value={value}
            >
              <Icon className="size-5" />
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="flex flex-1 justify-center lg:hidden">
          <TabsList className="grid w-full max-w-5xl grid-cols-6 bg-muted/80 p-1">
            {TABS.map(({ icon: Icon, label, value }) => (
              <TabsTrigger
                aria-label={label}
                className="gap-1.5 px-2 sm:px-3"
                key={value}
                value={value}
              >
                <Icon className="size-4 shrink-0" />
                <span className="hidden md:inline">{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </div>

      <div className="mt-auto hidden justify-center pt-6 lg:flex">
        <FeatureHighlightsDialog
          trigger={
            <Button
              aria-label="Open feature highlights"
              className="size-10 rounded-full border-border/70 bg-transparent text-muted-foreground hover:text-foreground"
              size="icon"
              type="button"
              variant="outline"
            >
              <CircleHelp className="size-5" />
            </Button>
          }
        />
      </div>
    </aside>
  );
}
