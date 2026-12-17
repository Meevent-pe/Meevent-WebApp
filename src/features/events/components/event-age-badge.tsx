import { ShieldCheck } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export function EventAgeBadge({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                "text-meevent-ink inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2 py-1 text-xs leading-none font-bold shadow-xs",
                className
            )}
        >
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span aria-hidden="true">18+</span>
            <span className="sr-only">Solo 18 años o más</span>
        </span>
    );
}
