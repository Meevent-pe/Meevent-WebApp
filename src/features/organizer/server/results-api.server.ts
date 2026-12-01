import "server-only";

import { accountRequest, eventPath } from "@/features/admissions/server/admissions-api.server";

interface Attendance {
    eventId: number;
    title: string;
    checkInClosesAt: string | null;
    attendanceFinal: boolean;
    eligibleTickets: number;
    webAttendees: number;
    doorAttendees: number;
    totalAttendees: number;
    absentTickets: number | null;
    attendancePercent: number | null;
}

interface Sales {
    web: {
        confirmedOrders: number;
        paidTickets: number;
        freeTickets: number;
        grossTicketSalesCents: number;
        blockedPaymentsCents: number;
        pendingRefundsCents: number;
        confirmedRefundsCents: number;
    };
    door: { tickets: number; amountCents: number };
    ticketTypes: {
        id: number;
        name: string;
        quantityTotal: number;
        quantityAvailable: number;
        quantityReserved: number;
        quantityPaid: number;
    }[];
}

export interface OrganizerEventPayout {
    status: string;
    estimatedWebNetCents: number;
    pendingRefundsCents: number;
    accountLastFour: string | null;
    transferredCents: number | null;
    transferredAt: string | null;
    bankReference: string | null;
    notice: string;
    meeventFeeCents: number;
    confirmedIzipayFeeCents: number;
    estimatedIzipayFeeCents: number;
    unreconciledWebOrders: number;
    grossTicketSalesCents: number;
    confirmedRefundsCents: number;
    retainedTicketSalesCents: number;
    earliestTransferAt: string | null;
}

interface Month {
    month: string;
    completedEvents: number;
    totalAttendees: number;
    averageAttendance: number | null;
}

export const resultsApi = {
    sales: (token: string, id: number) =>
        accountRequest<Sales>(token, `${eventPath(id)}/sales-summary`),
    attendance: (token: string, id: number) =>
        accountRequest<Attendance>(token, `${eventPath(id)}/attendance-summary`),
    payout: (token: string, id: number) =>
        accountRequest<OrganizerEventPayout>(token, `${eventPath(id)}/payout`),
    monthly: (token: string, from: string, to: string) =>
        accountRequest<{ months: Month[]; events: Attendance[] }>(
            token,
            `/organizer/attendance-summary?${new URLSearchParams({ from, to })}`
        ),
};
