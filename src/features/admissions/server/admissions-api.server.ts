import "server-only";

import type {
    AccountTicket,
    AdmissionChange,
    AssistedSale,
    Assignment,
    DoorTicket,
    Page,
    Refund,
    RefundEligibility,
    Sale,
    Scan,
    StaffMember,
} from "@/features/admissions/contracts";
import { organizerOrderPage } from "@/features/admissions/contracts";
import { BackendApiError, backendRequest } from "@/shared/services/backend-client.server";

export function accountRequest<T>(token: string, path: string, method = "GET", body?: unknown) {
    return backendRequest<T>(path, {
        method,
        body,
        headers: { Authorization: `Bearer ${token}` },
    });
}

export const eventPath = (id: number) => `/organizer/events/${id}`;
export const refundPath = (order: string) => `/account/orders/${encodeURIComponent(order)}/refunds`;
export const orderPath = (order: string) => `/organizer/orders/${encodeURIComponent(order)}`;
export const changesPath = (eventId: number, ticketId: number) =>
    `${eventPath(eventId)}/check-in/tickets/${ticketId}/changes`;

export const admissionsApi = {
    tickets: (token: string, page: number) =>
        accountRequest<Page<AccountTicket>>(token, `/account/tickets?page=${page}&size=20`),
    assignments: (token: string) => accountRequest<Assignment[]>(token, "/account/check-in/events"),
    staff: (token: string, id: number) =>
        accountRequest<StaffMember[]>(token, `${eventPath(id)}/check-in-staff`),
    door: (token: string, id: number, query: URLSearchParams) =>
        accountRequest<Page<DoorTicket>>(token, `${eventPath(id)}/door-list?${query}`),
    sales: (token: string, id: number, page: number, size = 20) =>
        accountRequest<Page<Sale>>(token, `${eventPath(id)}/door-sales?page=${page}&size=${size}`),
    quickSales: (token: string, id: number, page: number, size: number) =>
        accountRequest<Page<Sale>>(token, `${eventPath(id)}/door-sales/quick?page=${page}&size=${size}`),
    saleByOrder: (token: string, id: number, number: string) =>
        accountRequest<AssistedSale>(token, `${eventPath(id)}/assisted-sales/by-order/${encodeURIComponent(number)}`),
    orderActivity: (token: string, id: number) =>
        accountRequest<{ reservations: number; purchases: number; externalTickets: number }>(
            token, `${eventPath(id)}/orders/activity`
        ),
    sale: (token: string, id: number, saleId: number) =>
        accountRequest<AssistedSale>(token, `${eventPath(id)}/assisted-sales/${saleId}`),
    orders: async (token: string, id: number, query: URLSearchParams) =>
        organizerOrderPage.parse(await accountRequest(token, `${eventPath(id)}/orders?${query}`)),
    history: (token: string, id: number, ticketId: number) =>
        accountRequest<AdmissionChange[]>(token, changesPath(id, ticketId)),
    refunds: (token: string, order: string) => accountRequest<Refund[]>(token, refundPath(order)),
    eligibility: (token: string, order: string) =>
        accountRequest<RefundEligibility>(token, `${refundPath(order)}/eligibility`),
    async scan(token: string, qrCode: string, eventId?: number) {
        const path =
            eventId === undefined ? "/organizer/check-in" : `${eventPath(eventId)}/check-in`;
        return accountRequest<Scan>(token, path, "POST", {
            qrCode,
        }).catch((error: unknown) => {
            if (
                error instanceof BackendApiError &&
                error.status === 404 &&
                error.responseBody &&
                typeof error.responseBody === "object" &&
                "status" in error.responseBody &&
                error.responseBody.status === "INVALID"
            ) {
                return { status: "INVALID", attendee: null, usedAt: null } satisfies Scan;
            }
            throw error;
        });
    },
};
