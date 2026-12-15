import * as React from "react"

import { cn } from "@/lib/utils"

export type BadgeTone = "neutral" | "success" | "warning" | "info" | "danger"

const DOT: Record<BadgeTone, string> = {
  neutral: "bg-subtle-foreground",
  success: "bg-success",
  warning: "bg-rating", // the text colour looks brown at this size
  info: "bg-info",
  danger: "bg-destructive",
}

const SOFT: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  info: "bg-info/10 text-info",
  danger: "bg-destructive/10 text-destructive",
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  /** `dot` for a status, `soft` for the few chips that should stand out. */
  variant?: "dot" | "soft"
}

function Badge({ tone = "neutral", variant = "dot", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs font-medium",
        variant === "dot" ? "bg-card text-foreground" : ["border-transparent", SOFT[tone]],
        className
      )}
      {...props}
    >
      {variant === "dot" && <span className={cn("size-1.5 shrink-0 rounded-full", DOT[tone])} aria-hidden />}
      {children}
    </span>
  )
}

export { Badge }
