import { z } from "zod";
import { orderNumberSchema } from "./schemas";

export const verificationTokenSchema = z.uuid();
export const verificationCookieName = (requestId: string) => `meevent_verify_${requestId}`;
export const verificationLinkSchema = z.object({
    status: z.enum(["READY", "ALREADY_USED", "EXPIRED", "ORDER_UNAVAILABLE"]),
    canConfirm: z.boolean(),
    orderNumber: orderNumberSchema,
    eventTitle: z.string().nullish(),
});
export const verifiedOrderSchema = z.object({
    orderNumber: orderNumberSchema,
    status: z.literal("PAID"),
});

export type VerificationState =
    | { status: "READY" | "ALREADY_USED" | "CONFIRMED"; orderNumber: string; eventTitle?: string }
    | { status: "EXPIRED" | "ORDER_UNAVAILABLE" | "INVALID" }
    | { status: "RETRY"; retryAfterSeconds?: number };
