import { CheckCircle2, CircleAlert, Clock3, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

const tones = {
    info: { Icon: Info, className: "border-neutral-200 bg-neutral-50 text-neutral-900" },
    success: { Icon: CheckCircle2, className: "border-emerald-200 bg-emerald-50 text-emerald-950" },
    warning: { Icon: Clock3, className: "border-amber-200 bg-amber-50 text-amber-950" },
    error: { Icon: CircleAlert, className: "border-red-200 bg-red-50 text-red-950" },
};

export function JourneyNotice({
    title,
    children,
    tone = "info",
}: {
    title?: string;
    children?: ReactNode;
    tone?: keyof typeof tones;
}) {
    const { Icon, className } = tones[tone];
    return (
        <div
            role={tone === "error" ? "alert" : "status"}
            className={cn(
                "motion-safe:animate-in motion-safe:fade-in flex min-w-0 items-start gap-3 rounded-xl border px-3.5 py-3 text-sm leading-6 duration-200 sm:px-4",
                className
            )}
        >
            <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 wrap-break-word">
                {title && <p className="font-semibold">{title}</p>}
                {children}
            </div>
        </div>
    );
}
