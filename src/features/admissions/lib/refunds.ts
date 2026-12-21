import type { Refund, RefundEligibility } from "../contracts.ts";

export function ticketRefundHref(order: string) {
    return "/cuenta/entradas/" + encodeURIComponent(order) + "/reembolsos";
}

export function refundAvailability(eligibility: RefundEligibility, history: Refund[]) {
    if (history.some((refund) => refund.kind === "ORDER")) {
        return { status: "order-refund" } as const;
    }
    const requested = new Set(history.flatMap((refund) => refund.ticketIds));
    const tickets = eligibility.tickets.filter(
        (ticket) => ticket.status === "VALID" && !requested.has(ticket.id)
    );
    const changes = eligibility.changes.filter((change) => change.window_open);

    if (eligibility.tickets.length && eligibility.tickets.every(({ id }) => requested.has(id))) {
        return { status: "registered" } as const;
    }
    if (!eligibility.changes.length) {
        return { status: "no-change" } as const;
    }
    if (!changes.length) {
        const deadline = eligibility.changes
            .map((change) => change.refund_until)
            .filter((value): value is string => !!value && Number.isFinite(Date.parse(value)))
            .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
        return { status: "closed", deadline } as const;
    }
    if (!tickets.length) {
        return { status: "no-tickets" } as const;
    }
    return { status: "available", changes, tickets } as const;
}

export const refundErrors: Readonly<Record<string, string>> = {
    REFUND_INVALID_SELECTION: "Selecciona las entradas de este pedido que quieres devolver.",
    REFUND_ORDER_NOT_PAID:
        "El estado actual del pedido no permite solicitar esta devolución. Escríbenos si necesitas ayuda con el pago.",
    REFUND_NOT_ELIGIBLE: "Este cambio del evento no habilita una devolución para tu pedido.",
    REFUND_WINDOW_EXPIRED: "El plazo para solicitar esta devolución ya venció.",
    REFUND_TICKET_UNAVAILABLE:
        "Alguna entrada seleccionada ya fue usada, invalidada o cambió de estado. Actualiza la página para revisar las opciones.",
    REFUND_ALREADY_REQUESTED:
        "Una de las entradas seleccionadas ya tiene una solicitud. Revisa el historial del pedido.",
};
