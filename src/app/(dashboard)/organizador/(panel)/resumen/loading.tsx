import { Card } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

export default function OrganizerDashboardLoading() {
    return (
        <div aria-busy="true" className="@container/overview space-y-5 sm:space-y-6">
            <p role="status" className="sr-only">
                Cargando resumen…
            </p>
            <div
                className="flex flex-wrap items-center justify-between gap-3 pt-1"
                aria-hidden="true"
            >
                <div className="flex items-center gap-3">
                    <Skeleton className="size-10 rounded-lg" />
                    <div className="space-y-2">
                        <Skeleton className="h-8 w-32" />
                        <Skeleton className="h-3 w-48" />
                    </div>
                </div>
                <Skeleton className="h-10 w-64 max-w-full" />
            </div>
            <Card
                className="grid gap-5 rounded-xl border-neutral-200 p-5 shadow-none sm:p-7 @3xl/overview:grid-cols-[4fr_3fr]"
                aria-hidden="true"
            >
                <div className="space-y-4">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-8 w-64 max-w-full" />
                    <Skeleton className="h-4 w-48 max-w-full" />
                    <Skeleton className="h-14 w-80 max-w-full" />
                    <Skeleton className="h-9 w-36" />
                </div>
                <Skeleton className="hidden min-h-48 @3xl/overview:block" />
            </Card>
            <div
                className="grid gap-4 @4xl/overview:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
                aria-hidden="true"
            >
                {[0, 1].map((item) => (
                    <Card
                        key={item}
                        className="gap-4 rounded-lg border-neutral-200 p-4 shadow-none sm:p-5"
                    >
                        <Skeleton className="h-7 w-40" />
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </Card>
                ))}
            </div>
        </div>
    );
}
