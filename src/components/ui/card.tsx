import * as React from "react";
import { cn } from "@/lib/utils";

const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-lg border border-surface-container-high bg-surface-container-lowest shadow-ambient",
        className
      )}
      {...props}
    />
  )
);
Card.displayName = "Card";

export { Card };
