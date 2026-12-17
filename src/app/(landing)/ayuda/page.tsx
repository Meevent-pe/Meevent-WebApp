import Link from "next/link";
import type { Metadata } from "next";
import {
    ArrowRight,
    ArrowUpRight,
    Compass,
    KeyRound,
    Mail,
    MessageCircle,
    Ticket,
} from "lucide-react";

import { getSession } from "@/features/auth/session.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { createEventHref } from "@/features/organizer/lib/create-event-link";
import { supportWhatsAppHref } from "@/features/organizer/lib/support-whatsapp";
import { AttendeeHeader } from "@/shared/components/attendee/attendee-header";
import { HelpTopics } from "./help-topics";

export const metadata: Metadata = {
    title: "Centro de ayuda | Meevent",
    alternates: { canonical: "/ayuda" },
    description:
        "Encuentra ayuda para consultar tus entradas, recuperar el acceso o publicar un evento en Meevent.",
};

export default async function HelpPage() {
    const [session, filters] = await Promise.all([
        getSession(),
        catalogApi.filters().catch(() => null),
    ]);
    const shortcuts = [
        {
            label: "Mis entradas",
            detail: "Abre las entradas vinculadas a tu cuenta.",
            href: "/cuenta/entradas",
            icon: Ticket,
        },
        {
            label: "Recuperar acceso",
            detail: "Solicita un enlace para cambiar tu contraseña.",
            href: "/recuperar-contrasena",
            icon: KeyRound,
        },
        {
            label: "Crear un evento",
            detail: "Accede al espacio para organizadores.",
            href: createEventHref(session?.role),
            icon: ArrowUpRight,
        },
    ];
    return (
        <>
            <AttendeeHeader
                role={session?.role}
                categories={filters?.categories ?? []}
                returnTo="/ayuda"
            />
            <main id="contenido-principal" tabIndex={-1} className="bg-[#fbf8f9] text-[#291820]">
                <div className="mx-auto max-w-[86rem] space-y-8 px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
                    <header className="grid gap-5 border-b border-[#ebdfe3] pb-6 sm:pb-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8">
                        <div>
                            <h1 className="font-sans text-3xl font-bold tracking-tight sm:text-5xl">
                                Centro de ayuda
                            </h1>
                            <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#624954] sm:text-base">
                                Consulta tus entradas, recupera el acceso o resuelve dudas sobre
                                cómo publicar un evento.
                            </p>
                        </div>
                        <aside
                            aria-labelledby="ayuda-contacto"
                            className="border-t border-[#ebdfe3] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6"
                        >
                            <h2
                                id="ayuda-contacto"
                                className="scroll-mt-32 text-sm font-semibold lg:scroll-mt-20"
                            >
                                ¿Necesitas ayuda directa?
                            </h2>
                            <div className="text-meevent-ink mt-1 flex flex-wrap gap-x-4 gap-y-1 md:flex-col md:gap-0">
                                <a
                                    href="mailto:team@meevent.com.pe"
                                    className="inline-flex min-h-9 items-center gap-2 text-sm font-medium hover:underline"
                                >
                                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                                    team@meevent.com.pe
                                </a>
                                <a
                                    href={supportWhatsAppHref()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-9 items-center gap-2 text-sm font-medium hover:underline"
                                >
                                    <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                                    WhatsApp para organizadores
                                    <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
                                </a>
                            </div>
                        </aside>
                    </header>
                    <nav aria-label="Accesos frecuentes" className="grid gap-3 md:grid-cols-3">
                        {shortcuts.map(({ label, detail, href, icon: Icon }) => (
                            <Link
                                key={label}
                                href={href}
                                className="group focus-visible:outline-meevent-ink flex items-center gap-3 rounded-lg border border-[#ebdfe3] bg-white p-4 transition-colors hover:border-[#d97e93] hover:bg-[#fff4f6] focus-visible:outline-2"
                            >
                                <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50">
                                    <Icon className="size-4" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold">{label}</span>
                                    <span className="mt-0.5 block text-sm text-[#624954]">
                                        {detail}
                                    </span>
                                </span>
                            </Link>
                        ))}
                    </nav>
                    <HelpTopics />
                    <section
                        aria-labelledby="ayuda-explorar"
                        className="flex flex-wrap items-center gap-4 rounded-lg bg-[#291820] px-5 py-5 text-white sm:px-6"
                    >
                        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-white/10 text-[#f8c1cf]">
                            <Compass className="size-6" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <h2 id="ayuda-explorar" className="text-lg font-semibold">
                                Descubre eventos en Meevent
                            </h2>
                            <p className="mt-0.5 text-sm text-[#f0dce4]">
                                Busca próximos eventos por ciudad, categoría o fecha.
                            </p>
                        </div>
                        <Link
                            href="/#resultados"
                            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-white px-3 text-sm font-semibold text-[#291820] hover:bg-rose-50"
                        >
                            Explorar eventos <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </section>
                </div>
            </main>
        </>
    );
}
