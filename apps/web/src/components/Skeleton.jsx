export function Skeleton({ className = "" }) {
    return <div className={`animate-pulse rounded-[10px] bg-[#e7e7e7] ${className}`} />;
}

export function ListSkeleton({ rows = 3 }) {
    return (
        <div className="space-y-3" aria-label="Loading">
            {Array.from({ length: rows }).map((_, index) => (
                <div key={index} className="rounded-[16px] border border-[#e5e5e5] bg-white p-5">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="mt-3 h-4 w-2/3" />
                    <Skeleton className="mt-2 h-4 w-1/2" />
                </div>
            ))}
        </div>
    );
}
