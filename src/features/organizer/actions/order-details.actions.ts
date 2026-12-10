"use server";

import { getSession } from "@/features/auth/session.server";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { numberId } from "@/features/admissions/lib/view";
import { readAssistedOrderSale } from "@/features/organizer/server/external-sales.server";

async function detailToken(eventId: number, orderNumber: string) {
    if (!numberId(eventId) || !/^[a-zA-Z0-9-]{1,80}$/.test(orderNumber)) return null;
    const session = await getSession();
    return session?.role === "ORGANIZER" ? session.accessToken : null;
}

async function readOrderTicketGroups(token: string, eventId: number, orderNumber: string) {
    try {
        const { content, page } = await admissionsApi.door(
            token,
            eventId,
            new URLSearchParams({ search: orderNumber, page: "0", size: "100" })
        );
        const groups = new Map<string, number>();
        let count = 0;
        for (const ticket of content) {
            if (ticket.orderNumber !== orderNumber) continue;
            groups.set(ticket.ticketTypeName, (groups.get(ticket.ticketTypeName) ?? 0) + 1);
            count++;
        }
        return { groups: [...groups.entries()], count, complete: page.totalPages <= 1 };
    } catch {
        return null;
    }
}

async function findOrderAnswers(
    token: string,
    eventId: number,
    orderNumber: string,
    startPage: number
) {
    try {
        // The existing endpoint is event-wide and paginated. Only return the requested order.
        for (let page = startPage; page < startPage + 3; page++) {
            const { content, totalPages } = await workflowApi.answers(token, eventId, page, 100);
            const entry = content.find((row) => row.orderNumber === orderNumber);
            if (entry || page + 1 >= totalPages) {
                return { entry: entry ?? null, nextPage: null };
            }
        }
        return { entry: null, nextPage: startPage + 3 };
    } catch {
        return null;
    }
}

export async function readOrderDetails(
    eventId: number,
    orderNumber: string,
    assisted?: { totalCents: number; saleId?: number }
) {
    const token = await detailToken(eventId, orderNumber);
    if (!token) return { tickets: null, answers: null, sale: null };
    const [tickets, answers, sale] = await Promise.all([
        readOrderTicketGroups(token, eventId, orderNumber),
        findOrderAnswers(token, eventId, orderNumber, 0),
        assisted && Number.isSafeInteger(assisted.totalCents)
            ? readAssistedDetails(
                  token,
                  eventId,
                  orderNumber,
                  assisted.totalCents,
                  numberId(assisted.saleId) ?? undefined
              )
            : null,
    ]);
    return { tickets, answers, sale };
}

async function readAssistedDetails(
    token: string,
    eventId: number,
    orderNumber: string,
    totalCents: number,
    saleId?: number
) {
    try {
        const sale = await readAssistedOrderSale(token, eventId, orderNumber, totalCents, saleId);
        if (!sale) return null;
        const types = await workflowApi.tickets(token, eventId).catch(() => []);
        return {
            id: sale.id,
            ticketTypeName: types.find(({ id }) => id === sale.ticketTypeId)?.name ?? null,
            emailDeliveryStatus: sale.emailDeliveryStatus,
            omittedFormFields: sale.omittedFormFields,
            tickets: sale.tickets.map(({ id, status, qrCode }) => ({
                id,
                status,
                downloadable: Boolean(qrCode),
            })),
        };
    } catch {
        return null;
    }
}

export async function readOrderAnswers(eventId: number, orderNumber: string, startPage: number) {
    const token = await detailToken(eventId, orderNumber);
    if (!token || !Number.isSafeInteger(startPage) || startPage < 0 || startPage > 100_000)
        return null;
    return findOrderAnswers(token, eventId, orderNumber, startPage);
}
