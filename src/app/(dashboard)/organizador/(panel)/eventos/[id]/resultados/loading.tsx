import { Skeleton } from "@/shared/components/ui/skeleton";

export default function Loading() {
    return (
        <div
            className="@container space-y-6"
            role="status"
            aria-label="Cargando resultados del evento"
        >
            <div className="flex items-center gap-3" aria-hidden="true">
                <Skeleton className="size-11 shrink-0 motion-reduce:animate-none" />
                <div className="space-y-2">
                    <Skeleton className="h-6 w-46 max-w-full motion-reduce:animate-none" />
                    <Skeleton className="h-3 w-56 max-w-full motion-reduce:animate-none" />
                </div>
            </div>
            <div className="grid gap-4 @3xl:grid-cols-2" aria-hidden="true">
                {[0, 1].map((card) => (
                    <div
                        key={card}
                        className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
                    >
                        <Skeleton className="h-8 w-44 motion-reduce:animate-none" />
                        <Skeleton className="h-10 w-36 motion-reduce:animate-none" />
                        <Skeleton className="h-8 w-full motion-reduce:animate-none" />
                    </div>
                ))}
            </div>
            <div
                className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5"
                aria-hidden="true"
            >
                <Skeleton className="h-6 w-36 motion-reduce:animate-none" />
                <div className="flex flex-col items-center gap-4 min-[440px]:flex-row">
                    <Skeleton className="size-24 shrink-0 rounded-full motion-reduce:animate-none sm:size-28" />
                    <Skeleton className="h-20 w-full motion-reduce:animate-none" />
                </div>
            </div>
        </div>
    );
}
