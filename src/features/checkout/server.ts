import "server-only";
import { cookies } from "next/headers";
import { backendRequest } from "@/shared/services/backend-client.server";
import { checkoutStatusSchema, orderNumberSchema } from "./schemas";

export const checkoutCookie = (number: string) =>
    `meevent_checkout_${orderNumberSchema.parse(number)}`;
export async function orderHeaders(number: string) {
    const token = (await cookies()).get(checkoutCookie(number))?.value;
    if (!token) throw new Error("No se conserva el acceso a esta compra en este navegador.");
    return { "X-Order-Access": token };
}
export async function readCheckout(number: string) {
    return checkoutStatusSchema.parse(
        await backendRequest(
            `/public/payments/${encodeURIComponent(orderNumberSchema.parse(number))}/status`,
            { headers: await orderHeaders(number) }
        )
    );
}

export async function readCheckoutEvent(number: string) {
    orderNumberSchema.parse(number);
    const slug = (await cookies()).get(`meevent_checkout_event_${number}`)?.value;
    return slug && /^[a-z0-9-]{1,120}$/.test(slug) ? { slug, title: "" } : null;
}
