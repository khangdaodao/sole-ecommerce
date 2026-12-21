export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="aspect-[4/5] w-full rounded-[8px] skeleton-shimmer" />
      <div className="h-3 w-20 rounded-[4px] skeleton-shimmer" />
      <div className="h-4 w-44 rounded-[4px] skeleton-shimmer" />
      <div className="h-3 w-16 rounded-[4px] skeleton-shimmer" />
    </div>
  );
}
