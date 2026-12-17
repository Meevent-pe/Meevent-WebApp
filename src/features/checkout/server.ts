import "server-only";
import { cookies } from "next/headers";
import { readEventForVisitor } from "@/features/events/catalog/read-event.server";
import { backendRequest } from "@/shared/services/backend-client.server";
import { checkoutStatusSchema, orderNumberSchema } from "./schemas";

export const checkoutCookie = (number: string) =>
    `meevent_checkout_${orderNumberSchema.parse(number)}`;
export async function orderHeaders(number: string) {
    const token = (await cookies()).get(checkoutCookie(number))?.value;
    if (!token) throw new Error("No se conserva el acceso a esta compra en este navegador.");
    return { "X-Order-Access": token };
}
export async function readCheckout(number: string, includeSummary = false) {
    return checkoutStatusSchema.parse(
        await backendRequest(
            `/public/payments/${encodeURIComponent(orderNumberSchema.parse(number))}/status${includeSummary ? "?includeSummary=true" : ""}`,
            { headers: await orderHeaders(number) }
        )
    );
}

export async function readCheckoutEvent(number: string) {
    orderNumberSchema.parse(number);
    const slug = (await cookies()).get(`meevent_checkout_event_${number}`)?.value;
    if (!slug || !/^[a-z0-9-]{1,120}$/.test(slug)) return null;
    const result = await readEventForVisitor(slug).catch(() => null);
    return {
        slug,
        title: result?.event.title ?? "",
        bannerUrl: result?.event.bannerUrl,
        startsAt: result?.event.startDate,
        location: result?.event.location,
    };
}
