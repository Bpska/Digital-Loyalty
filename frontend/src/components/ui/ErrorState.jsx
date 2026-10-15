import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ErrorState({
  title = "Failed to load data",
  message = "An unexpected error occurred while communicating with the service.",
  errorCode,
  onRetry,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-8 rounded-xl border border-destructive/20 bg-destructive/5 max-w-lg mx-auto",
        className
      )}
    >
      <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-display font-bold text-foreground mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground mb-4 leading-relaxed">{message}</p>
      {errorCode && (
        <span className="font-mono text-[10px] text-destructive bg-destructive/10 px-2 py-0.5 rounded mb-4">
          Error: {errorCode}
        </span>
      )}
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          size="sm"
          className="h-8 px-3 text-xs gap-1.5 border-border hover:bg-surface"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Try Again
        </Button>
      )}
    </div>
  );
}

export default ErrorState;
