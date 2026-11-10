import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export function AccountSection({
    title,
    description,
    icon,
    children,
    plain = false,
    compact = false,
}: {
    title: string;
    description?: string;
    icon?: ReactNode;
    children: ReactNode;
    plain?: boolean;
    compact?: boolean;
}) {
    return (
        <section
            className={cn(
                plain
                    ? "border-b border-neutral-200 pb-6"
                    : "rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7",
                compact && !plain && "rounded-lg p-4 shadow-none sm:p-5"
            )}
        >
            <header className={cn("mb-6 flex items-start gap-3", compact && "mb-4 items-center")}>
                {icon && (
                    <span
                        className={cn(
                            "bg-meevent-primary/10 text-meevent-primary flex size-10 shrink-0 items-center justify-center rounded-xl",
                            compact && "text-meevent-ink size-9 rounded-lg bg-rose-50"
                        )}
                        aria-hidden="true"
                    >
                        {icon}
                    </span>
                )}
                <div>
                    <h2 className="text-lg font-semibold text-neutral-950">{title}</h2>
                    {description && (
                        <p className="mt-1 text-sm leading-6 text-neutral-500">{description}</p>
                    )}
                </div>
            </header>
            {children}
        </section>
    );
}
