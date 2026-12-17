import "server-only";

import { BackendApiError, backendRequest } from "@/shared/services/backend-client.server";
import {
    verificationLinkSchema,
    verificationTokenSchema,
    verifiedOrderSchema,
    type VerificationState,
} from "./order-verification";

const endpoint = "/public/orders/verify";
const options = { headers: { Accept: "application/json" }, redirect: "error" } as const;

function verificationFailure(error: unknown): VerificationState {
    if (error instanceof BackendApiError) {
        if (error.status === 400) return { status: "INVALID" };
        if (error.status === 410) return { status: "EXPIRED" };
        if (error.status === 409 || error.status === 404) return { status: "ORDER_UNAVAILABLE" };
        if (error.status === 429)
            return { status: "RETRY", retryAfterSeconds: error.retryAfterSeconds };
    }
    return { status: "RETRY" };
}

export async function inspectOrderVerification(raw: unknown): Promise<VerificationState> {
    const token = verificationTokenSchema.safeParse(raw);
    if (!token.success) return { status: "INVALID" };
    try {
        const query = new URLSearchParams({ token: token.data });
        const link = verificationLinkSchema.parse(
            await backendRequest(`${endpoint}?${query}`, options)
        );
        if (link.status === "ALREADY_USED")
            return { status: link.status, orderNumber: link.orderNumber };
        if (link.status === "EXPIRED") return { status: link.status };
        if (link.status !== "READY" || !link.canConfirm) return { status: "ORDER_UNAVAILABLE" };
        return {
            status: "READY",
            orderNumber: link.orderNumber,
            eventTitle: link.eventTitle ?? undefined,
        };
    } catch (error) {
        return verificationFailure(error);
    }
}

export async function confirmOrderVerification(raw: unknown): Promise<VerificationState> {
    const token = verificationTokenSchema.safeParse(raw);
    if (!token.success) return { status: "INVALID" };
    try {
        const order = verifiedOrderSchema.parse(
            await backendRequest(endpoint, {
                ...options,
                method: "POST",
                body: { token: token.data },
            })
        );
        return { status: "CONFIRMED", orderNumber: order.orderNumber };
    } catch (error) {
        const result = verificationFailure(error);
        if (result.status === "INVALID") return inspectOrderVerification(token.data);
        return result;
    }
}
