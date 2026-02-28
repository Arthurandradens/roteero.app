"use client";

import { ExternalLink } from "lucide-react";

interface ShareBadgeProps {
  href: string;
  label: string;
}

export default function ShareBadge({ href, label }: ShareBadgeProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 text-xs font-medium text-[hsl(var(--ocean))] font-body rounded-full border border-[hsl(var(--ocean)/0.15)] bg-[hsl(var(--ocean-light)/0.3)] px-2.5 py-0.5 transition-colors hover:bg-[hsl(var(--ocean-light))]"
    >
      {label} <ExternalLink className="w-2.5 h-2.5" />
    </a>
  );
}
