import { Mail, QrCode } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { JourneyStatus } from "@/features/admissions/components/journey-ui";
import { ticketLabels } from "@/features/admissions/contracts";
import type { readOrderDetails } from "@/features/organizer/actions/order-details.actions";
import { downloadTicketQr } from "@/features/organizer/lib/ticket-qr-image";
import { Spinner } from "@/shared/components/ui/spinner";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";

type AssistedDetails = Awaited<ReturnType<typeof readOrderDetails>>["sale"];

const deliveryLabels: Record<string, string> = {
    PENDING: "Pendiente",
    PROCESSING: "En proceso",
    SENT: "Enviado",
    FAILED: "Falló el envío",
    NOT_REQUESTED: "Sin envío",
    RATE_LIMITED: "En espera",
};

export function AssistedTicketDelivery({
    sale,
    eventId,
    eventTitle,
    eventDate,
    eventLocation,
    ticketTypeName,
    orderNumber,
    buyerName,
}: {
    sale: AssistedDetails | undefined;
    eventId: number;
    eventTitle: string;
    eventDate?: string;
    eventLocation?: string;
    ticketTypeName?: string;
    orderNumber: string;
    buyerName?: string | null;
}) {
    return (
        <Accordion type="single" collapsible className="rounded-md border border-neutral-200">
            <AccordionItem value="delivery">
                <AccordionTrigger className="items-center gap-2 px-3 py-2.5 hover:bg-neutral-50 hover:no-underline">
                    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-2">
                            <Mail className="text-meevent-ink size-4 shrink-0" aria-hidden="true" />
                            Entrega de entradas
                        </span>
                        {sale === undefined ? (
                            <span className="h-5 w-14 rounded-full bg-neutral-100 motion-safe:animate-pulse">
                                <span className="sr-only">Cargando estado de entrega</span>
                            </span>
                        ) : (
                            <JourneyStatus
                                tone={
                                    sale?.emailDeliveryStatus === "SENT"
                                        ? "success"
                                        : sale?.emailDeliveryStatus === "RATE_LIMITED"
                                          ? "warning"
                                          : "neutral"
                                }
                            >
                                {deliveryLabels[sale?.emailDeliveryStatus ?? ""] ??
                                    "Sin información"}
                            </JourneyStatus>
                        )}
                    </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-2 border-t border-neutral-200 pb-0">
                    {sale === undefined ? (
                        <Skeleton
                            className="m-3 h-12"
                            aria-label="Cargando entradas para entrega"
                        />
                    ) : sale ? (
                        <>
                            {(sale.emailDeliveryStatus === "RATE_LIMITED" ||
                                sale.omittedFormFields.length > 0) && (
                                <div className="space-y-1 px-3 pt-2 text-xs text-neutral-600">
                                    {sale.emailDeliveryStatus === "RATE_LIMITED" && (
                                        <p>En espera por límite de correo.</p>
                                    )}
                                    {sale.omittedFormFields.length > 0 && (
                                        <p className="wrap-anywhere">
                                            Preguntas omitidas · {sale.omittedFormFields.join(", ")}
                                        </p>
                                    )}
                                </div>
                            )}
                            {sale.tickets.length > 0 ? (
                                <table
                                    className="w-full text-sm"
                                    aria-label="Entrega de entradas del pedido"
                                >
                                    <thead className="bg-neutral-50 text-xs text-neutral-600">
                                        <tr>
                                            <th
                                                scope="col"
                                                className="w-18 px-3 py-1.5 text-left font-medium"
                                            >
                                                Entrada
                                            </th>
                                            <th
                                                scope="col"
                                                className="px-2 py-1.5 text-left font-medium"
                                            >
                                                Estado
                                            </th>
                                            <th
                                                scope="col"
                                                className="w-14 px-2 py-1.5 text-center font-medium"
                                            >
                                                QR
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-neutral-100">
                                        {sale.tickets.map((ticket, index) => {
                                            const position = index + 1;
                                            return (
                                                <tr key={ticket.id}>
                                                    <th
                                                        scope="row"
                                                        className="px-3 py-0.5 text-left font-medium tabular-nums"
                                                    >
                                                        <span className="sr-only">Entrada </span>
                                                        {position}
                                                    </th>
                                                    <td className="px-2 py-0.5 text-neutral-700">
                                                        {ticketLabels[ticket.status] ??
                                                            ticket.status}
                                                    </td>
                                                    <td className="px-2 py-0.5 text-center">
                                                        {ticket.downloadable ? (
                                                            <TicketQrDownload
                                                                href={`/api/organizer/downloads/events/${eventId}/assisted/${sale.id}/${ticket.id}`}
                                                                eventTitle={eventTitle}
                                                                eventDate={eventDate}
                                                                eventLocation={eventLocation}
                                                                ticketTypeName={ticketTypeName}
                                                                orderNumber={orderNumber}
                                                                buyerName={buyerName}
                                                                position={position}
                                                                total={sale.tickets.length}
                                                                ticketId={ticket.id}
                                                            />
                                                        ) : (
                                                            <span className="inline-grid h-9 place-items-center text-neutral-500">
                                                                <span aria-hidden="true">—</span>
                                                                <span className="sr-only">
                                                                    QR no disponible
                                                                </span>
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="px-3 py-2 text-neutral-600">
                                    No hay entradas para esta venta.
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="px-3 py-2 text-neutral-600">
                            No pudimos cargar el estado de entrega ni los QR.
                        </p>
                    )}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    );
}

function TicketQrDownload(props: Parameters<typeof downloadTicketQr>[0]) {
    const [pending, setPending] = useState(false);

    async function download() {
        if (pending) return;
        setPending(true);
        try {
            await downloadTicketQr(props);
        } catch {
            toast.error("No pudimos descargar el QR de esta entrada. Vuelve a intentarlo.");
        } finally {
            setPending(false);
        }
    }

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <button
                    type="button"
                    className="text-meevent-ink inline-grid size-9 place-items-center rounded-md hover:bg-rose-50 focus-visible:outline-2"
                    onClick={download}
                    aria-busy={pending}
                    aria-disabled={pending}
                    aria-label={`Descargar QR de la entrada ${props.position}`}
                >
                    {pending ? (
                        <Spinner className="size-4" aria-hidden="true" />
                    ) : (
                        <QrCode className="size-4" aria-hidden="true" />
                    )}
                </button>
            </TooltipTrigger>
            <TooltipContent>Descargar QR</TooltipContent>
        </Tooltip>
    );
}
