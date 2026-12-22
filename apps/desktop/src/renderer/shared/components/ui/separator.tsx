import { Separator as SeparatorPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/renderer/shared/lib/class-names";

function Separator({
  className,
  ...props
}: React.ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      data-slot="separator"
      decorative
      className={cn("shrink-0 bg-border h-px w-full", className)}
      {...props}
    />
  );
}

export { Separator };
