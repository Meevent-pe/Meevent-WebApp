import { notFound, redirect } from "next/navigation";
import { CheckoutShell } from "@/features/checkout/checkout-shell";
import { CheckoutUnavailable } from "@/features/checkout/checkout-unavailable";
import { Checkout } from "@/features/checkout/payment-form";
import { orderNumberSchema, showsPaymentStep } from "@/features/checkout/schemas";
import { readCheckout, readCheckoutEvent } from "@/features/checkout/server";
export const dynamic = "force-dynamic";
export const metadata = {
    title: "Resultado de compra | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};
export default async function CheckoutResultPage({
    params,
}: {
    params: Promise<{ orderNumber: string }>;
}) {
    const number = (await params).orderNumber;
    if (!orderNumberSchema.safeParse(number).success) notFound();
    let order;
    try {
        order = await readCheckout(number, true);
    } catch {
        return (
            <CheckoutUnavailable
                title="No pudimos consultar el resultado"
                description="Abre la compra en el navegador donde hiciste la reserva. Si ya pagaste, conserva el número de orden al contactar a Meevent."
                retryHref={`/pago/${number}/resultado`}
                orderNumber={number}
            />
        );
    }
    if (showsPaymentStep(order)) redirect(`/pago/${number}`);
    const event = order.summary?.event ?? (await readCheckoutEvent(number));
    return (
        <CheckoutShell step={3} paymentRequired={order.totalCents > 0} event={event}>
            <Checkout initial={order} event={event} resultView />
        </CheckoutShell>
    );
}
