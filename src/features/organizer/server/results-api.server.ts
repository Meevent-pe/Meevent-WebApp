import "server-only";

import { accountRequest, eventPath } from "@/features/admissions/server/admissions-api.server";

export interface Attendance {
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

export interface Sales {
    web: {
        confirmedOrders: number;
        paidTickets: number;
        freeTickets: number;
        grossTicketSalesCents: number;
        estimatedOrganizerNetCents: number;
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
        quantityDoor: number;
        isActive?: boolean;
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

interface PeriodSalesTotals {
    webGrossCents: number;
    externalCents: number;
    webNetCents: number;
    acquired: number;
    capacity: number;
}

export interface PeriodSalesReport {
    totals: PeriodSalesTotals & {
        transferredCents: number;
        commissionCents: number;
        processingCents: number;
        confirmedRefundsCents: number;
    };
    months: { month: string; webGrossCents: number; externalCents: number }[];
    events: (PeriodSalesTotals & {
        eventId: number;
        title: string;
        startsAt: string;
        transferredCents: number | null;
    })[];
    page: number;
    totalEvents: number;
    totalPages: number;
}

export const resultsApi = {
    periodSales: (token: string, from: string, to: string, page: number) =>
        accountRequest<PeriodSalesReport>(
            token,
            `/organizer/sales-results?${new URLSearchParams({ from, to, page: String(page) })}`
        ),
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
