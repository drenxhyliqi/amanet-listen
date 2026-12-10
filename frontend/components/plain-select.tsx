import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// A native select with our own arrow, the browser one sits too close to the edge.
// Size it with className, like h-10 or w-44.
export function PlainSelect({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select
        {...props}
        className="h-full w-full appearance-none rounded-lg border border-tint/10 bg-surface pr-10 pl-3 text-sm text-body outline-none focus-visible:border-brand"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-soft" />
    </div>
  );
}
