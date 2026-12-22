import Link from "next/link";
import { CalendarClock, CircleHelp, LifeBuoy, Mail, Undo2 } from "lucide-react";
import { notFound } from "next/navigation";

import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import {
    JourneyBack,
    JourneyStatus,
    linkStyle,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { RefundForm } from "@/features/admissions/components/refund-form";
import { refundAvailability, ticketRefundHref } from "@/features/admissions/lib/refunds";
import { displayDate, soles } from "@/features/admissions/lib/view";
import { legalLinks } from "@/features/legal/links";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { buttonVariants } from "@/shared/components/ui/button";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = { ...privatePage, title: "Ayuda y devoluciones | Meevent" };

const card = "rounded-lg border border-[#ebdfe3] bg-white p-4 sm:p-5";
const supportEmail = "team@meevent.com.pe";

const responses = {
    "order-refund": {
        title: "Tu pedido tiene una devolución registrada",
        text: "Consulta el historial para conocer el estado y el importe de la devolución.",
    },
    "no-change": {
        title: "Por ahora no puedes pedir una devolución por cambio",
        text: "Si el evento cambia de fecha, hora o lugar y el cambio afecta a tu compra, aquí podrás ver si puedes pedir una devolución.",
    },
    "no-tickets": {
        title: "No tienes entradas que puedas devolver",
        text: "Puedes pedir una devolución por entradas que sigan vigentes y que aún no hayas usado. Si ya pediste una, consulta tu historial.",
    },
    closed: {
        title: "Ya pasó el plazo para pedir una devolución",
        text: "Si tienes dudas sobre la fecha límite, escríbenos con tu número de pedido.",
    },
    registered: {
        title: "Ya solicitaste la devolución de estas entradas",
        text: "Consulta tu historial para ver en qué estado está tu solicitud.",
    },
};

const questions = [
    {
        id: "cuando",
        question: "¿Cuándo puedo pedir una devolución por un cambio?",
        answer: "Si hay un cambio importante que afecta a tu compra, como una nueva fecha, un horario distinto o un cambio de local, aquí verás si puedes pedir una devolución, qué entradas puedes devolver y hasta cuándo.",
    },
    {
        id: "conservar",
        question: "¿Qué hago si quiero conservar mis entradas?",
        answer: "Puedes seguir usando tus entradas para asistir. Si devuelves solo algunas, podrás usar las que conserves.",
    },
    {
        id: "cancelacion",
        question: "¿Qué hago si cancelaron mi evento o tuve un problema con el pago?",
        answer: "Si cancelaron tu evento, revisa el aviso en el correo que usaste para comprar. Si tienes dudas, ves un cargo duplicado o te cobraron y no recibiste tus entradas, escríbenos con tu número de pedido.",
    },
    {
        id: "estado",
        question: "¿Qué significa que mi devolución esté pendiente?",
        answer: "Ya recibimos tu solicitud. Te enviaremos un correo cuando la devolución se confirme. El tiempo en que verás el dinero reflejado depende de tu medio de pago. Si tienes dudas, escríbenos con tu número de pedido.",
    },
];

export default async function RefundPage({ params }: { params: Promise<{ orderNumber: string }> }) {
    const { orderNumber } = await params;
    const path = ticketRefundHref(orderNumber);
    const session = await requireJourneySession(path);
    const [info, history] = await loadJourney(path, () =>
        Promise.all([
            admissionsApi.eligibility(session.accessToken, orderNumber),
            admissionsApi.refunds(session.accessToken, orderNumber),
        ])
    ).catch((error: unknown) => {
        if (error instanceof BackendApiError && [403, 404].includes(error.status)) notFound();
        throw error;
    });

    const availability = refundAvailability(info, history);
    const supportHref = `mailto:${supportEmail}?subject=${encodeURIComponent("Ayuda con el pedido " + orderNumber)}`;

    return (
        <>
            <JourneyBack href="/cuenta/entradas">Volver a Mis entradas</JourneyBack>
            <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 border-b border-neutral-200/80 pb-4">
                <span className="text-meevent-ink grid size-9 place-items-center rounded-lg bg-rose-50 sm:size-11">
                    <Undo2 className="size-5" aria-hidden="true" />
                </span>
                <h1 className="text-2xl leading-tight font-semibold tracking-[-0.035em] text-[#291820] sm:text-4xl">
                    Ayuda y devoluciones
                </h1>
                <p className="col-start-2 text-sm leading-6 text-neutral-600">
                    Tu pedido <span className="font-semibold text-[#291820]">{orderNumber}</span>
                </p>
            </header>

            <div className="grid gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
                <div className="min-w-0 rounded-lg border border-[#ebdfe3] bg-white">
                    <section aria-labelledby="devolucion-cambio" className="p-4 sm:p-5">
                        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <h2
                                id="devolucion-cambio"
                                className="text-base font-semibold text-[#291820] sm:text-lg"
                            >
                                Devolución por cambio del evento
                            </h2>
                            {availability.status === "available" && (
                                <JourneyStatus tone="success">Disponible</JourneyStatus>
                            )}
                        </header>
                        {availability.status === "available" ? (
                            <RefundForm
                                key={availability.tickets.map(({ id }) => id).join("-")}
                                order={orderNumber}
                                changes={availability.changes}
                                tickets={availability.tickets}
                            />
                        ) : (
                            <div className="flex items-start gap-3 rounded-lg bg-neutral-50 p-3.5">
                                <CalendarClock
                                    className="text-meevent-ink mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1.5 text-sm leading-relaxed text-neutral-700">
                                    <p className="font-semibold text-[#291820]">
                                        {responses[availability.status].title}
                                    </p>
                                    <p>{responses[availability.status].text}</p>
                                    {availability.status === "closed" && availability.deadline && (
                                        <p className="text-xs text-neutral-600">
                                            Tu plazo terminó el{" "}
                                            <time dateTime={availability.deadline}>
                                                {displayDate(availability.deadline)}
                                            </time>{" "}
                                            (Lima)
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="historial-devoluciones"
                        className="border-t border-[#ebdfe3] px-4 py-3 sm:px-5"
                    >
                        <h2
                            id="historial-devoluciones"
                            className="text-base font-semibold text-[#291820] sm:text-lg"
                        >
                            Historial de solicitudes
                        </h2>
                        {history.length === 0 ? (
                            <p className="mt-2 text-sm text-neutral-600">
                                Todavía no has pedido una devolución.
                            </p>
                        ) : (
                            <ul className="mt-2 divide-y divide-neutral-200">
                                {history.map((refund) => {
                                    const confirmed = refund.status === "CONFIRMED";
                                    const date = refund.confirmedAt ?? refund.createdAt;
                                    return (
                                        <li
                                            key={(refund.kind ?? "TICKETS") + refund.id}
                                            className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3 last:pb-0"
                                        >
                                            <div className="min-w-0 space-y-1">
                                                <p className="text-sm font-semibold">
                                                    {refund.amountCents > 0
                                                        ? soles(refund.amountCents)
                                                        : "Sin importe a devolver"}
                                                </p>
                                                <p className="text-xs text-neutral-600">
                                                    {refund.kind === "ORDER"
                                                        ? "Saldo del pedido"
                                                        : refund.ticketIds.length === 1
                                                          ? "1 entrada"
                                                          : refund.ticketIds.length + " entradas"}
                                                </p>
                                                {date && (
                                                    <p className="text-xs text-neutral-600">
                                                        {refund.confirmedAt
                                                            ? "Confirmada: "
                                                            : "Registrada: "}
                                                        <time dateTime={date}>
                                                            {displayDate(date)}
                                                        </time>
                                                    </p>
                                                )}
                                            </div>
                                            <JourneyStatus
                                                tone={
                                                    confirmed
                                                        ? "success"
                                                        : refund.status === "PENDING"
                                                          ? "warning"
                                                          : "neutral"
                                                }
                                            >
                                                {confirmed
                                                    ? refund.amountCents > 0
                                                        ? "Devuelta"
                                                        : "Confirmada"
                                                    : refund.status === "PENDING"
                                                      ? "Pendiente"
                                                      : "Registrada"}
                                            </JourneyStatus>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {history.some(
                            (refund) => refund.status === "CONFIRMED" && refund.amountCents > 0
                        ) && (
                            <p className="mt-3 text-xs leading-relaxed text-neutral-600">
                                Si tu devolución confirmada aún no se refleja en tu medio de pago,{" "}
                                <a href={supportHref} className="text-meevent-ink underline">
                                    contacta a soporte
                                </a>{" "}
                                con tu número de pedido.
                            </p>
                        )}
                    </section>
                </div>

                <aside
                    aria-labelledby="soporte-compra"
                    className="self-start rounded-lg border border-[#efdae2] bg-[#fcf3f6] p-4 sm:p-5"
                >
                    <div className="flex items-center gap-2 text-[#291820]">
                        <LifeBuoy className="text-meevent-ink size-4 shrink-0" aria-hidden="true" />
                        <h2 id="soporte-compra" className="font-semibold">
                            ¿Tuviste un problema con la compra?
                        </h2>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#624954]">
                        Si necesitas ayuda con un pago, una cancelación o tus entradas, escríbenos
                        con tu número de pedido.
                    </p>
                    <p className="mt-2 text-sm font-semibold wrap-anywhere text-[#291820] select-text">
                        {supportEmail}
                    </p>
                    <a
                        href={supportHref}
                        className={buttonVariants({
                            variant: "outline",
                            className:
                                "text-meevent-ink mt-3 border-rose-200 bg-white hover:bg-rose-50",
                        })}
                    >
                        <Mail className="size-4" aria-hidden="true" /> Escribir a soporte
                    </a>
                </aside>
            </div>

            <section aria-labelledby="preguntas-devoluciones" className={card}>
                <h2
                    id="preguntas-devoluciones"
                    className="flex items-center gap-2 text-base font-semibold text-[#291820] sm:text-lg"
                >
                    <CircleHelp className="text-meevent-ink size-4 shrink-0" aria-hidden="true" />
                    Preguntas frecuentes
                </h2>
                <Accordion type="single" collapsible className="mt-2">
                    {questions.map(({ id, question, answer }) => (
                        <AccordionItem key={id} value={id} className="border-neutral-200">
                            <AccordionTrigger className="py-3 text-[#291820] hover:no-underline">
                                {question}
                            </AccordionTrigger>
                            <AccordionContent className="text-sm leading-relaxed text-neutral-600">
                                {answer}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
                <Link
                    href={legalLinks.general.href + "#seccion-8"}
                    className={linkStyle + " mt-2 inline-flex text-sm"}
                >
                    Política de cambios, cancelaciones y devoluciones
                </Link>
            </section>
        </>
    );
}
