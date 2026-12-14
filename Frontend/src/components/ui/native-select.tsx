import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { FIELD, FIELD_HEIGHT } from "./field"

/** A plain <select>, which phones show with their own picker. `className` sizes and places the whole field. */
const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <span className={cn("relative block w-full", className)}>
    <select
      ref={ref}
      className={cn(FIELD, FIELD_HEIGHT, "appearance-none truncate pr-9 font-normal")}
      {...props}
    />
    <ChevronDown
      className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden
    />
  </span>
))
NativeSelect.displayName = "NativeSelect"

export { NativeSelect }
