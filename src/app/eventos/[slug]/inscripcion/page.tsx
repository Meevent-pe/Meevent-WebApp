import { notFound } from "next/navigation";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { readEventForVisitor } from "@/features/events/catalog/read-event.server";
import { formFieldsSchema } from "@/features/events/schemas/workflow.schemas";
import { RegistrationForm } from "@/features/checkout/registration-form";
import { CheckoutShell } from "@/features/checkout/checkout-shell";
import { CheckoutUnavailable } from "@/features/checkout/checkout-unavailable";
import { JourneyNotice } from "@/shared/components/ui/journey-notice";
import { paidCheckoutEnabled } from "@/features/checkout/availability.server";
import { readTicketSelection } from "@/features/checkout/ticket-selection";

export const dynamic = "force-dynamic";
export const metadata = {
    title: "Reservar entradas | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};
export default async function RegisterPage({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ entradas?: string | string[] }>;
}) {
    const { slug } = await params;
    if (!/^[a-z0-9-]{1,120}$/.test(slug)) notFound();
    const registration = await readEventForVisitor(slug)
        .then(({ event, session }) => ({
            event,
            session,
            questions: formFieldsSchema.parse(
                event.formSchemaJson ? JSON.parse(event.formSchemaJson) : []
            ),
        }))
        .catch((error: unknown) => {
            if (error instanceof BackendApiError && error.status === 404) notFound();
            return null;
        });

    if (!registration) {
        return (
            <CheckoutUnavailable
                title="No se pudo cargar el registro"
                description="Vuelve a consultar la disponibilidad para iniciar tu reserva."
                retryHref={"/eventos/" + encodeURIComponent(slug) + "/inscripcion"}
                event={{ slug, title: "" }}
            />
        );
    }

    const { event, session, questions } = registration;
    const ticketTypes = paidCheckoutEnabled
        ? event.ticketTypes
        : event.ticketTypes.filter((ticket) => ticket.priceCents === 0);
    const salesAvailable =
        event.salesEnabled && event.publicationStatus === "PUBLISHED" && !event.salesBlockReason;
    const paidTicketsPaused =
        salesAvailable &&
        !paidCheckoutEnabled &&
        event.ticketTypes.some(
            (ticket) => ticket.priceCents > 0 && ticket.salesStatus === "ON_SALE"
        );
    const canReserve =
        salesAvailable && ticketTypes.some((ticket) => ticket.salesStatus === "ON_SALE");
    const selected = readTicketSelection((await searchParams).entradas);
    const initialQuantities = Object.fromEntries(
        ticketTypes
            .filter((ticket) => ticket.salesStatus === "ON_SALE" && selected[ticket.id])
            .map((ticket) => [ticket.id, Math.min(selected[ticket.id], ticket.maxPerOrder ?? 10)])
    );

    return (
        <CheckoutShell step={1} event={{ slug, title: event.title }}>
            <h1 className="text-2xl font-bold tracking-tight text-[#291820] sm:text-3xl">
                Reservar entradas
            </h1>
            {event.ageDeclaration && (
                <JourneyNotice tone="warning" title="Solo para personas de 18 años o más">
                    El organizador podrá solicitar un documento de identidad en el ingreso.
                </JourneyNotice>
            )}
            {paidTicketsPaused && (
                <JourneyNotice tone="warning">
                    La venta de entradas de pago está temporalmente pausada.
                </JourneyNotice>
            )}
            {canReserve ? (
                <RegistrationForm
                    key={JSON.stringify([
                        session?.email,
                        initialQuantities,
                        event.ageDeclaration?.version,
                    ])}
                    event={{ ...event, ticketTypes }}
                    questions={questions}
                    initialQuantities={initialQuantities}
                    accountEmail={session?.email}
                />
            ) : (
                !paidTicketsPaused && (
                    <JourneyNotice title="Reservas no disponibles" tone="warning">
                        Consulta la ficha del evento para conocer el estado de la venta.
                    </JourneyNotice>
                )
            )}
        </CheckoutShell>
    );
}
