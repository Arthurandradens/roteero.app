import { Skeleton } from "@/components/ui/skeleton";

export default function TripEditLoading() {
  return (
    <div className="min-h-screen bg-sand-light">
      {/* Header skeleton */}
      <div className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-8">
        {/* Sidebar skeleton */}
        <aside className="w-72 shrink-0 space-y-6">
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <Skeleton className="h-px w-full" />
          <div className="space-y-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        </aside>

        {/* Main content skeleton */}
        <main className="flex-1 space-y-8">
          {/* Schedule section skeleton */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="px-5 py-3 bg-ocean-light/30 border-b border-border">
                <Skeleton className="h-6 w-24" />
              </div>
              <div className="divide-y divide-border">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-5 py-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-4 w-14" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                    <Skeleton className="h-3 w-32 ml-[4.5rem]" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Checklist section skeleton */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <Skeleton className="h-7 w-28" />
              <Skeleton className="h-8 w-16" />
            </div>
            <div className="rounded-lg border border-border bg-card">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-5 py-4 flex items-center gap-3 border-b border-border last:border-0">
                  <Skeleton className="h-6 w-8" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
