"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export function EventPageSections({
    header,
    children,
    tickets,
}: {
    header: ReactNode;
    children: ReactNode;
    tickets?: ReactNode;
}) {
    const [section, setSection] = useState<"tickets" | "info">("info");
    useEffect(() => {
        function showTicketAnchor() {
            if (window.location.hash === "#entradas") {
                setSection("tickets");
                requestAnimationFrame(() =>
                    document.getElementById("entradas")?.scrollIntoView({ block: "start" })
                );
            }
        }
        const frame = requestAnimationFrame(showTicketAnchor);
        window.addEventListener("hashchange", showTicketAnchor);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("hashchange", showTicketAnchor);
        };
    }, []);
    return (
        <div
            data-section={section}
            className={cn(
                "group/event-page grid min-w-0 items-start gap-5 sm:gap-7",
                tickets && "lg:grid-cols-[minmax(0,1fr)_minmax(19rem,23rem)] lg:gap-x-12"
            )}
            onClick={(event) => {
                if (
                    event.target instanceof Element &&
                    event.target.closest('a[href="#entradas"]')
                ) {
                    if (section === "info") {
                        event.preventDefault();
                        setSection("tickets");
                        requestAnimationFrame(() =>
                            document
                                .getElementById("entradas")
                                ?.scrollIntoView({ behavior: "smooth", block: "start" })
                        );
                    }
                }
            }}
        >
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">{header}</div>
            {tickets && (
                <nav
                    aria-label="Secciones del evento"
                    className="grid grid-cols-2 border-b border-rose-100 lg:hidden"
                >
                    {(
                        [
                            ["info", "Más información"],
                            ["tickets", "Entradas"],
                        ] as const
                    ).map(([value, label]) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={section === value}
                            onClick={() => setSection(value)}
                            className={cn(
                                "min-h-12 border-b-2 text-sm font-semibold transition-colors",
                                section === value
                                    ? "text-meevent-ink border-meevent-ink"
                                    : "border-transparent text-neutral-600"
                            )}
                        >
                            {label}
                        </button>
                    ))}
                </nav>
            )}
            <div
                className={cn(
                    "min-w-0 space-y-6 sm:space-y-8 lg:col-start-1 lg:row-start-2",
                    tickets && section !== "info" && "hidden lg:block"
                )}
            >
                {children}
            </div>
            {tickets && (
                <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-stretch">
                    {tickets}
                </div>
            )}
        </div>
    );
}
