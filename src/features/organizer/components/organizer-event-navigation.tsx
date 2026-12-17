"use client";

import { BarChart3, ScanLine, Settings2, Ticket } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/shared/lib/utils";
import { OrganizerLinkIcon } from "./organizer-link-icon";
import { OrganizerScrollNav } from "./organizer-scroll-nav";

const sections = [
    { segment: "", label: "Configuración", icon: Settings2 },
    { segment: "pedidos", label: "Pedidos", icon: Ticket, operation: true },
    { segment: "ingreso", label: "Ingreso", icon: ScanLine, operation: true },
    { segment: "resultados", label: "Resultados", icon: BarChart3, operation: true },
];

export function OrganizerEventNavigation({ id, published }: { id: number; published: boolean }) {
    const path = usePathname();
    const base = `/organizador/eventos/${id}`;

    return (
        <OrganizerScrollNav
            label="Secciones del evento"
            activeKey={`${path}:${published}`}
            className="border-b border-neutral-200"
        >
            {sections
                .filter((section) => !section.operation || published)
                .map(({ segment, label, icon: Icon }) => {
                    const href = segment ? `${base}/${segment}` : base;
                    const active =
                        path === href ||
                        (segment !== "" && path.startsWith(`${href}/`)) ||
                        (segment === "" && path === `${base}/invitaciones`);
                    return (
                        <Link
                            key={label}
                            href={href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "focus-visible:outline-meevent-ink inline-flex min-h-10 shrink-0 items-center gap-2 rounded-t-md border-b-2 px-2.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] sm:px-3",
                                active
                                    ? "border-meevent-ink text-meevent-ink"
                                    : "border-transparent text-neutral-700 hover:bg-neutral-100"
                            )}
                        >
                            <OrganizerLinkIcon>
                                <Icon className="size-4 shrink-0" aria-hidden="true" />
                            </OrganizerLinkIcon>
                            {label}
                        </Link>
                    );
                })}
        </OrganizerScrollNav>
    );
}
