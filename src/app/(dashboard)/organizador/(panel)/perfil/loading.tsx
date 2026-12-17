import { Skeleton } from "@/shared/components/ui/skeleton";

export default function Loading() {
    return (
        <div aria-busy="true">
            <p role="status" className="sr-only">
                Cargando perfil del organizador…
            </p>
            <div aria-hidden="true" className="space-y-7">
                <div className="space-y-4 border-b border-neutral-200 pb-6">
                    <Skeleton className="h-9 w-72 max-w-full" />
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-11 rounded-full" />
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-28" />
                            <Skeleton className="h-4 w-44" />
                        </div>
                    </div>
                </div>
                <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_17.5rem] xl:gap-10">
                    <div className="space-y-3 border-b border-neutral-200 pb-5 lg:order-2 lg:border-b-0 lg:border-l lg:pb-0 lg:pl-6">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-7 w-24 rounded-full" />
                        <Skeleton className="h-4 w-56 max-w-full" />
                    </div>
                    <div className="@container max-w-xl space-y-5">
                        <Skeleton className="h-10 w-44" />
                        <div className="grid gap-5 @md:grid-cols-2">
                            {[0, 1].map((field) => (
                                <div key={field} className="space-y-2">
                                    <Skeleton className="h-4 w-24" />
                                    <Skeleton className="h-12 w-full rounded-xl" />
                                </div>
                            ))}
                        </div>
                        <Skeleton className="h-28 w-full rounded-xl" />
                    </div>
                </div>
            </div>
        </div>
    );
}
