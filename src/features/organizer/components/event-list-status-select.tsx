"use client";

import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";

export function EventListStatusSelect({
    current,
    options,
}: {
    current: string;
    options: { href: string; label: string }[];
}) {
    const router = useRouter();

    return (
        <Select value={current} onValueChange={(href) => router.push(href, { scroll: false })}>
            <SelectTrigger
                aria-label="Filtrar eventos por estado"
                className="focus-visible:ring-meevent-ink/40 h-10 rounded-md border border-neutral-200 bg-white px-3 text-sm shadow-xs focus-visible:ring-2"
            >
                <span className="flex min-w-0 items-center gap-2">
                    <SlidersHorizontal
                        className="text-meevent-ink size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <SelectValue />
                </span>
            </SelectTrigger>
            <SelectContent>
                {options.map(({ href, label }) => (
                    <SelectItem key={href} value={href}>
                        {label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
