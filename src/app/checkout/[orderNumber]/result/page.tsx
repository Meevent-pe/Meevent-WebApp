import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckoutShell } from "@/features/checkout/checkout-shell";
import { Checkout } from "@/features/checkout/payment-form";
import { orderNumberSchema } from "@/features/checkout/schemas";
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
        order = await readCheckout(number);
    } catch {
        return (
            <CheckoutShell step={3}>
                <h1 className="text-xl font-semibold">No pudimos consultar el resultado</h1>
                <p>
                    Abre la compra en el navegador donde hiciste la reserva y vuelve a consultar. Si
                    ya pagaste, conserva el número de orden y contacta a Meevent.
                </p>
                <p className="font-mono">{number}</p>
                <Link className="underline" href={`/checkout/${number}`}>
                    Consultar mi compra
                </Link>
            </CheckoutShell>
        );
    }
    if (order.status === "PENDING" && !order.fulfillmentBlocked) redirect(`/checkout/${number}`);
    return (
        <CheckoutShell step={3} event={await readCheckoutEvent(number)}>
            <Checkout initial={order} resultView />
        </CheckoutShell>
    );
}
