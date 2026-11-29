import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function OrganizerRouteState({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <section className="max-w-lg space-y-4 py-5" aria-labelledby="organizer-route-status">
            <CircleAlert className="text-meevent-ink size-6" aria-hidden="true" />
            <div className="space-y-1.5">
                <h2 id="organizer-route-status" className="text-xl font-semibold tracking-tight">
                    {title}
                </h2>
                <p className="text-sm leading-6 text-neutral-600">{description}</p>
            </div>
            <div className="flex flex-wrap gap-3">{children}</div>
        </section>
    );
}
