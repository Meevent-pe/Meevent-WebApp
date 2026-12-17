import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export const eventSection =
    "space-y-4 border-t border-neutral-200 pt-6 first-of-type:border-t-0 first-of-type:pt-0";

export function OrganizerEventHeading({
    title,
    description,
    icon,
    action,
    children,
    appearance = "card",
}: {
    title: string;
    description?: string;
    icon?: ReactNode;
    action?: ReactNode;
    children?: ReactNode;
    appearance?: "card" | "plain";
}) {
    const Heading = appearance === "plain" ? "h2" : "h1";
    return (
        <header
            className={cn(
                "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 flex flex-wrap items-center justify-between gap-4 duration-300",
                appearance === "plain" && "pt-2 sm:pt-3",
                appearance === "card" &&
                    "rounded-2xl border border-rose-100 bg-linear-to-br from-white to-rose-100/75 p-5 shadow-xs sm:px-7 sm:py-6"
            )}
        >
            <div className="flex min-w-0 flex-1 basis-full items-start gap-3.5 sm:basis-auto">
                {icon && (
                    <span
                        className={cn(
                            "text-meevent-ink grid size-11 shrink-0 place-items-center rounded-xl",
                            appearance === "plain" ? "bg-rose-50" : "bg-rose-100"
                        )}
                    >
                        {icon}
                    </span>
                )}
                <div className="min-w-0 space-y-2">
                    <Heading
                        className={cn(
                            "text-2xl font-semibold tracking-tight wrap-break-word text-[#291820]",
                            appearance === "card" && "sm:text-3xl"
                        )}
                    >
                        {title}
                    </Heading>
                    {(description || children) && (
                        <div className="space-y-2 text-sm leading-6 text-neutral-700">
                            {description && <p>{description}</p>}
                            {children}
                        </div>
                    )}
                </div>
            </div>
            {action}
        </header>
    );
}
