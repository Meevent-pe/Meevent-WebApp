import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Mail, MessageCircle } from "lucide-react";
import { getSession } from "@/features/auth/session.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { backendRequest } from "@/shared/services/backend-client.server";
import { complaintBookSchema } from "@/features/legal/complaint-contract";
import { ComplaintForm } from "@/features/legal/complaint-form";
import { AttendeeHeader } from "@/shared/components/attendee/attendee-header";
import { buttonVariants } from "@/shared/components/ui/button";

const bookPath = "/libro-de-reclamaciones";
const supportEmail = "team@meevent.com.pe";

export const metadata = {
    title: "Libro de Reclamaciones | Meevent",
    description: "Presenta un reclamo o una queja sobre tu experiencia en Meevent y recibe tu constancia.",
    alternates: { canonical: bookPath },
};

export default async function ClaimsBookPage() {
    const [book, session, filters] = await Promise.all([
        backendRequest("/public/complaints/book").then((value) => complaintBookSchema.parse(value)).catch(() => null),
        getSession(),
        catalogApi.filters().catch(() => null),
    ]);
    const provider = book?.available ? book.provider : null;

    return (
        <>
            <div className="print:hidden">
                <AttendeeHeader role={session?.role} categories={filters?.categories ?? []} returnTo={bookPath} />
            </div>
            <main id="contenido-principal" tabIndex={-1} className="min-h-[55vh] bg-[#fbf8f9] text-[#291820] print:min-h-0 print:bg-white">
                <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
                    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebdfe3] pb-5 sm:pb-7 print:hidden">
                        <div className="flex items-start gap-3 sm:gap-4">
                            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#f1e2e9] text-meevent-ink sm:size-12">
                                <BookOpen className="size-5 sm:size-6" aria-hidden />
                            </span>
                            <div>
                                <h1 className="font-sans text-2xl font-bold tracking-tight sm:text-4xl">Libro de Reclamaciones</h1>
                                <p className="mt-1.5 text-sm leading-relaxed text-[#624954] sm:text-base">
                                    Registra un reclamo o una queja sobre un producto, un servicio o la atención recibida en Meevent.
                                </p>
                            </div>
                        </div>
                        <Link href="/ayuda" className={buttonVariants({ variant: "outline", className: "bg-white text-meevent-ink" })}>
                            Centro de ayuda <ArrowRight className="size-4" aria-hidden />
                        </Link>
                    </header>
                    <div className="mt-5 grid min-w-0 gap-5 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-7 print:block print:mt-0">
                        <div className="min-w-0">
                            {provider ? <ComplaintForm /> : (
                                <section aria-labelledby="libro-no-disponible" className="rounded-lg border border-[#ebdfe3] bg-white p-5 sm:p-7">
                                    <div className="flex items-start gap-3">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#f7ecf1] text-meevent-ink">
                                            <Clock3 className="size-4" aria-hidden />
                                        </span>
                                        <div>
                                            <h2 id="libro-no-disponible" className="text-lg font-semibold">Formulario temporalmente no disponible</h2>
                                            <p className="mt-1 text-sm leading-relaxed text-[#624954]">
                                                Intenta acceder nuevamente más tarde. Si necesitas ayuda mientras tanto, puedes escribirnos.
                                            </p>
                                        </div>
                                    </div>
                                    <a href={`mailto:${supportEmail}`} className={buttonVariants({ variant: "outline", className: "mt-4 bg-white text-meevent-ink sm:ml-12" })}>
                                        <Mail className="size-4" aria-hidden /> {supportEmail}
                                    </a>
                                </section>
                            )}
                        </div>
                        <aside aria-label="Información sobre el Libro de Reclamaciones" className="space-y-5 print:hidden">
                            {provider && (
                                <section className="rounded-lg border border-[#ebdfe3] bg-white p-4">
                                    <h2 className="text-sm font-semibold">Datos del proveedor</h2>
                                    <dl className="mt-3 space-y-1 text-sm leading-relaxed text-[#624954]">
                                        <div><dt className="sr-only">Razón social</dt><dd className="font-medium text-[#291820]">{provider.name}</dd></div>
                                        <div><dt className="inline font-medium">RUC </dt><dd className="inline">{provider.ruc}</dd></div>
                                        <div><dt className="sr-only">Domicilio</dt><dd className="wrap-anywhere">{provider.address}</dd></div>
                                    </dl>
                                </section>
                            )}
                            <section className="rounded-lg border border-[#ebdfe3] bg-[#f6eef2] p-4">
                                <h2 className="flex items-center gap-2 text-sm font-semibold">
                                    <MessageCircle className="size-4 text-meevent-ink" aria-hidden /> Reclamo o queja
                                </h2>
                                <dl className="mt-3 space-y-2 text-sm leading-relaxed text-[#624954]">
                                    <div><dt className="font-medium text-[#291820]">Reclamo</dt><dd>Sobre un producto o servicio.</dd></div>
                                    <div><dt className="font-medium text-[#291820]">Queja</dt><dd>Sobre la atención que recibiste.</dd></div>
                                </dl>
                                {provider && (
                                    <p className="mt-3 border-t border-[#e9dbe3] pt-3 text-sm leading-relaxed text-[#624954]">
                                        Te responderemos en un máximo de <strong>15 días hábiles</strong>.
                                    </p>
                                )}
                            </section>
                        </aside>
                    </div>
                </div>
            </main>
        </>
    );
}
