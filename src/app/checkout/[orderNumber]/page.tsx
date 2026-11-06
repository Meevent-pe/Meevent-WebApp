import { readCheckout, readCheckoutEvent } from "@/features/checkout/server";
import { orderNumberSchema } from "@/features/checkout/schemas";
import { Checkout } from "@/features/checkout/payment-form";
import { notFound, redirect } from "next/navigation";
import { CheckoutShell } from "@/features/checkout/checkout-shell";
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
        order = await readCheckout(number);
    } catch {
        return (
            <main className="mx-auto max-w-2xl space-y-4 p-8">
                <h1 className="text-xl font-semibold">No se pudo consultar tu compra</h1>
                <p>
                    Abre esta página en el navegador donde creaste la reserva. Si el acceso expiró y
                    ya pagaste, contacta a Meevent con el número de orden.
                </p>
                <p>{number}</p>
            </main>
        );
    }
    if (order.status !== "PENDING" || order.fulfillmentBlocked)
        redirect(`/checkout/${number}/result`);
    return (
        <CheckoutShell step={2} event={await readCheckoutEvent(number)}>
            <Checkout initial={order} />
        </CheckoutShell>
    );
}
