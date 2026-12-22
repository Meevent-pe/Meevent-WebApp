"use server";
import { cookies } from "next/headers";
import { getSession } from "@/features/auth/session.server";
import { z } from "zod";
import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";
import {
    registrationSchema,
    guestRegistrationSchema,
    registrationResponseSchema,
    paymentFormSchema,
    orderNumberSchema,
    signedReturnSchema,
} from "./schemas";
import { checkoutCookie, orderHeaders, readCheckout } from "./server";
import { checkoutFailure } from "./error-result";

function failure(error: unknown) {
    if (error instanceof BackendApiError && error.status < 500)
        return { ...checkoutFailure(error.payload), retryAfterSeconds: error.retryAfterSeconds };
    if (error instanceof z.ZodError)
        return {
            success: false as const,
            message: error.issues.map((i) => i.message).join(" "),
            fieldErrors: Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message])),
        };
    return {
        success: false as const,
        message: "No se pudo consultar la compra. Comprueba su estado antes de reintentar.",
        fieldErrors: {} as Record<string, string>,
    };
}
export async function registerForEvent(slug: string, input: unknown) {
    try {
        if (!/^[a-z0-9-]{1,120}$/.test(slug)) throw new Error("Invalid slug");
        const session = await getSession();
        const data = (session ? registrationSchema : guestRegistrationSchema).parse(input);
        const order = registrationResponseSchema.parse(
            await backendRequest(`/public/events/${encodeURIComponent(slug)}/register`, {
                method: "POST",
                body: { ...data, buyerEmail: session ? undefined : data.buyerEmail },
                headers: session ? { Authorization: `Bearer ${session.accessToken}` } : undefined,
                signal: AbortSignal.timeout(25000),
            })
        );
        (await cookies()).set(checkoutCookie(order.orderNumber), order.checkoutAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 86400,
        });
        (await cookies()).set(`meevent_checkout_event_${order.orderNumber}`, slug, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 86400,
        });
        return { success: true as const, orderNumber: order.orderNumber };
    } catch (error) {
        return failure(error);
    }
}
export async function initCheckout(number: string) {
    try {
        orderNumberSchema.parse(number);
        const form = paymentFormSchema.parse(
            await backendRequest("/public/payments/init", {
                method: "POST",
                body: { orderNumber: number },
                headers: await orderHeaders(number),
                signal: AbortSignal.timeout(20000),
            })
        );
        return { success: true as const, form };
    } catch (error) {
        return failure(error);
    }
}
export async function refreshCheckout(number: string) {
    try {
        return { success: true as const, order: await readCheckout(number) };
    } catch (error) {
        return failure(error);
    }
}
export async function resendOrderVerification(number: string) {
    try {
        orderNumberSchema.parse(number);
        await backendRequest(`/public/orders/${number}/verification-email`, {
            method: "POST",
            headers: await orderHeaders(number),
        });
        return { success: true as const };
    } catch (error) {
        return failure(error);
    }
}
export async function verifyCheckoutReturn(number: string, input: unknown) {
    try {
        // Check the guest capability first. Never trust an unverified browser status.
        await readCheckout(number);
        const body = signedReturnSchema.parse(input);
        const payload = z
            .object({ orderDetails: z.object({ orderId: orderNumberSchema }) })
            .parse(JSON.parse(body["kr-answer"]));
        if (payload.orderDetails.orderId !== number) throw new Error("Wrong order");
        await backendRequest("/public/payments/izipay/return", { method: "POST", body });
        return { success: true as const, order: await readCheckout(number) };
    } catch (error) {
        return failure(error);
    }
}
