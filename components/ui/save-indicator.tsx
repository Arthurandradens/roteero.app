"use client";

import { Cloud, CloudOff, Check, Loader2 } from "lucide-react";
import type { SaveStatus } from "@/hooks/use-auto-save";

interface SaveIndicatorProps {
  status: SaveStatus;
}

export function SaveIndicator({ status }: SaveIndicatorProps) {
  if (status === "idle") return null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-body text-muted-foreground">
      {status === "pending" && (
        <>
          <Cloud className="w-3.5 h-3.5" />
          <span>Unsaved</span>
        </>
      )}
      {status === "saving" && (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Saving...</span>
        </>
      )}
      {status === "saved" && (
        <>
          <Check className="w-3.5 h-3.5 text-green-600" />
          <span>Saved</span>
        </>
      )}
      {status === "error" && (
        <>
          <CloudOff className="w-3.5 h-3.5 text-destructive" />
          <span>Error</span>
        </>
      )}
    </span>
  );
}
