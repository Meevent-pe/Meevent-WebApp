import { readCheckout, readCheckoutEvent } from "@/features/checkout/server";
import { orderNumberSchema, showsPaymentStep } from "@/features/checkout/schemas";
import { Checkout } from "@/features/checkout/payment-form";
import { notFound, redirect } from "next/navigation";
import { CheckoutShell } from "@/features/checkout/checkout-shell";
import { CheckoutUnavailable } from "@/features/checkout/checkout-unavailable";
export const dynamic = "force-dynamic";
export const metadata = {
    title: "Tu compra | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};
export default async function CheckoutPage({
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
                title="No se pudo consultar tu compra"
                description="Abre esta página en el navegador donde creaste la reserva. Si ya pagaste, conserva el número de orden al contactar a Meevent."
                retryHref={`/pago/${number}`}
                orderNumber={number}
            />
        );
    }
    if (!showsPaymentStep(order)) redirect(`/pago/${number}/resultado`);
    const event = order.summary?.event ?? (await readCheckoutEvent(number));
    return (
        <CheckoutShell step={2} event={event}>
            <Checkout initial={order} event={event} />
        </CheckoutShell>
    );
}
