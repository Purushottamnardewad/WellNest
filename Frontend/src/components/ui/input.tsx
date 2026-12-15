import * as React from "react"

import { cn } from "@/lib/utils"
import { FIELD, FIELD_HEIGHT } from "./field"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn("block", FIELD, FIELD_HEIGHT, className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
