"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleHelp, MessageCircle, ScanLine, Settings2, Ticket, UserRound } from "lucide-react";
import { supportWhatsAppHref } from "@/features/organizer/lib/support-whatsapp";
import { cn } from "@/shared/lib/utils";

const destinations = [
    { href: "/cuenta/entradas", label: "Mis entradas", Icon: Ticket },
    { href: "/cuenta/ajustes", label: "Ajustes de cuenta", Icon: Settings2 },
    { href: "/cuenta/ingreso", label: "Check-in asignado", Icon: ScanLine },
    { href: "/ayuda", label: "Centro de ayuda", Icon: CircleHelp },
];

const navItem =
    "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-[#624954] hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-meevent-ink lg:w-full";

export function AccountCenterNav({
    email,
    hasCheckIn,
    organizer,
}: {
    email: string;
    hasCheckIn: boolean;
    organizer: boolean;
}) {
    const pathname = usePathname();
    return (
        <aside className="min-w-0 rounded-lg border border-neutral-200 bg-white p-2 lg:sticky lg:top-24 lg:p-3">
            <div className="mb-2 hidden items-center gap-3 rounded-md bg-neutral-50 p-3 lg:flex">
                <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-white">
                    <UserRound className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-semibold">Mi cuenta</p>
                    <p className="mt-0.5 text-xs wrap-anywhere text-neutral-600">{email}</p>
                </div>
            </div>
            <nav
                aria-label="Centro de cuenta"
                className="relative flex gap-1 overflow-x-auto p-1 lg:block lg:space-y-1"
            >
                {destinations
                    .filter(({ href }) => hasCheckIn || href !== "/cuenta/ingreso")
                    .map(({ href, label, Icon }) => {
                        const active = pathname === href || pathname.startsWith(href + "/");
                        return (
                            <Link
                                key={href}
                                href={
                                    organizer && href === "/cuenta/ajustes"
                                        ? "/organizador/ajustes"
                                        : href
                                }
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    navItem,
                                    active && "text-meevent-ink bg-neutral-100 font-semibold"
                                )}
                            >
                                <Icon className="size-4 shrink-0" aria-hidden="true" /> {label}
                            </Link>
                        );
                    })}
                <a
                    href={supportWhatsAppHref(
                        "Hola, equipo de Meevent. Necesito ayuda con mi cuenta de asistente."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={navItem}
                >
                    <MessageCircle className="size-4 shrink-0" aria-hidden="true" /> Contáctanos
                    <span className="sr-only"> por WhatsApp (abre en otra pestaña)</span>
                </a>
            </nav>
        </aside>
    );
}
