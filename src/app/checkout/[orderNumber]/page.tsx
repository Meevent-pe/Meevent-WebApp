import Link from "next/link";
import { readCheckout } from "@/features/checkout/server";
import { orderNumberSchema } from "@/features/checkout/schemas";
import { Checkout } from "@/features/checkout/payment-form";
import { notFound } from "next/navigation";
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
    try {
        return (
            <main className="mx-auto max-w-2xl space-y-5 px-5 py-10">
                <Link href="/" className="text-meevent-primary font-semibold">
                    Meevent
                </Link>
                <Checkout initial={await readCheckout(number)} />
            </main>
        );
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
}
