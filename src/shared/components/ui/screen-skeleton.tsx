import { Skeleton } from "@/shared/components/ui/skeleton";

export function ScreenSkeleton({
    label,
    kind,
}: {
    label: string;
    kind: "list" | "form" | "report";
}) {
    return (
        <div aria-busy="true">
            <p className="sr-only" role="status">
                {label}
            </p>
            <div aria-hidden="true" className="space-y-6">
                <div className="space-y-3 border-b border-neutral-200 pb-5">
                    <Skeleton className="h-8 w-52 max-w-full" />
                    <Skeleton className="h-4 w-72 max-w-full" />
                </div>
                {kind === "form" ? (
                    <div className="max-w-lg space-y-5">
                        {[0, 1, 2].map((field) => (
                            <div key={field} className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-9 w-full" />
                            </div>
                        ))}
                        <Skeleton className="h-10 w-32" />
                    </div>
                ) : (
                    <div className="divide-y divide-neutral-200">
                        {[0, 1, 2, 3].map((row) => (
                            <div key={row} className="flex items-center gap-4 py-4">
                                {kind === "list" && (
                                    <Skeleton className="size-14 shrink-0 rounded-lg" />
                                )}
                                <div className="min-w-0 flex-1 space-y-2">
                                    <Skeleton className="h-4 w-36 max-w-full" />
                                    <Skeleton className="h-3 w-52 max-w-full" />
                                </div>
                                <Skeleton className="h-5 w-16 shrink-0" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
