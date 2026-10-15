import React from "react";
import { cn } from "@/lib/utils";

export function KeyHint({ shortcut, className, ...props }) {
  if (!shortcut) return null;

  return (
    <kbd
      className={cn(
        "inline-flex items-center justify-center font-mono text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded border border-border bg-surface-container text-muted-foreground shadow-xs select-none",
        className
      )}
      {...props}
    >
      {shortcut}
    </kbd>
  );
}

export default KeyHint;
