import { z } from "zod";

export type TicketStatus = "VALID" | "USED" | "CANCELLED";
export const ticketLabels: Record<TicketStatus, string> = {
    VALID: "Disponible",
    USED: "Ingreso registrado",
    CANCELLED: "Invalidada",
};

export interface Page<T> {
    content: T[];
    page: { totalPages: number; number: number };
}

export interface AccountTicket {
    id: number;
    orderNumber: string;
    eventId: number;
    eventTitle: string;
    eventSlug: string;
    eventBannerUrl?: string | null;
    venueName?: string | null;
    startsAt: string;
    timezone: string;
    ticketTypeName: string;
    status: TicketStatus;
    usedAt: string | null;
    qrCode: string | null;
}

export interface Assignment {
    eventId: number;
    title: string;
    startsAt: string;
    endsAt: string;
    timezone: string;
}

export interface Scan {
    status: "VALID" | "INVALID" | "ALREADY_USED" | "CANCELLED";
    attendee: { fullName: string; ticketTypeName: string } | null;
    usedAt: string | null;
    eventTitle?: string | null;
}

export interface StaffMember {
    userId: number;
    email: string;
    grantedAt: string;
}

export interface DoorTicket {
    id: number;
    orderNumber: string;
    attendeeFullName: string;
    ticketTypeName: string;
    status: TicketStatus;
    usedAt: string | null;
    usedByUserId: number | null;
    attended: boolean;
    refundStatus: "PENDING" | "CONFIRMED" | null;
}

export type AdmissionAction = "ADMIT" | "REVERT";
export interface AdmissionChange {
    requestId: string;
    actorUserId: number;
    action: AdmissionAction;
    reason: string;
    previousUsedAt: string | null;
    previousUserId: number | null;
    recordedAt: string;
}

export interface Sale {
    id: number;
    ticketTypeId: number;
    quantity: number;
    amountCents: number;
    recordedAt: string;
    assisted: boolean;
}

export interface AssistedSale extends Omit<Sale, "assisted"> {
    orderNumber: string;
    buyerEmail: string | null;
    emailDeliveryStatus: string;
    omittedFormFields: string[];
    tickets: { id: number; status: TicketStatus; qrCode: string | null }[];
}

export const saleLimits = {
    assisted: { quantity: 50, amountCents: 5_000_000 },
    door: { quantity: 5000, amountCents: 500_000_000 },
} as const;

export const organizerOrderStatus = z.enum([
    "PENDING",
    "PENDING_VERIFICATION",
    "PAID",
    "FAILED",
    "EXPIRED",
    "REFUNDED",
    "PAID_OVERSOLD",
    "ASSISTED",
]);
export const organizerRefund = z.object({
    id: z.number().int().positive(),
    kind: z.enum(["TICKETS", "ORDER"]),
    amountCents: z.number().int().safe().nonnegative(),
    status: z.enum(["PENDING", "CONFIRMED"]),
    ticketCount: z.number().int().nonnegative(),
    ticketIds: z.array(z.number().int().positive()).optional(),
    createdAt: z.string(),
    confirmedAt: z.string().nullish(),
});
export type OrganizerRefund = z.infer<typeof organizerRefund>;
export const organizerOrderPage = z.object({
    content: z.array(
        z
            .object({
                orderNumber: z.string(),
                buyerEmail: z.string().nullish(),
                buyerFullName: z.string().nullish(),
                status: organizerOrderStatus,
                totalCents: z.number().int().safe().nonnegative(),
                createdAt: z.string(),
                expiresAt: z.string().nullish(),
                refunds: z.array(organizerRefund).optional(),
            })
            .transform((order) => {
                const knownBuyer = ["PAID", "ASSISTED", "REFUNDED", "PAID_OVERSOLD"].includes(
                    order.status
                );
                return {
                    ...order,
                    buyerEmail: knownBuyer ? (order.buyerEmail ?? null) : null,
                    buyerFullName: knownBuyer ? (order.buyerFullName ?? null) : null,
                };
            })
    ),
    page: z.object({
        totalPages: z.number().int().nonnegative(),
        number: z.number().int().nonnegative(),
    }),
});

export interface RefundEligibility {
    tickets: { id: number; name: string; status: TicketStatus }[];
    changes: {
        change_id: number;
        communicated_at: string | null;
        refund_until: string | null;
        window_open: boolean;
    }[];
}

export interface Refund {
    id: number;
    changeId: number | null;
    kind?: "TICKETS" | "ORDER";
    amountCents: number;
    status: string;
    ticketIds: number[];
    createdAt?: string | null;
    confirmedAt: string | null;
}
