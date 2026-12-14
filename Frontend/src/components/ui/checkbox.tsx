import * as React from "react"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

/** A real checkbox with our look. `className` places it. */
const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">
>(({ className, ...props }, ref) => (
  <span className={cn("relative inline-flex size-4 shrink-0", className)}>
    <input
      ref={ref}
      type="checkbox"
      className="focus-ring peer size-4 cursor-pointer appearance-none rounded-[5px] border border-input bg-card shadow-xs transition-colors duration-150 checked:border-primary checked:bg-primary hover:border-foreground/25 checked:hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
      {...props}
    />
    <Check
      className="pointer-events-none absolute inset-0.5 hidden size-3 stroke-[3] text-primary-foreground peer-checked:block"
      aria-hidden
    />
  </span>
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
