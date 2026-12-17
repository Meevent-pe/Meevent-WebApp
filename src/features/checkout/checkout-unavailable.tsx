import Link from "next/link";
import { CheckoutShell } from "./checkout-shell";
import { buttonVariants } from "@/shared/components/ui/button";

export function CheckoutUnavailable({
    title,
    description,
    retryHref,
    orderNumber,
    event,
}: {
    title: string;
    description: string;
    retryHref?: string;
    orderNumber?: string;
    event?: { slug: string; title: string };
}) {
    return (
        <CheckoutShell step={orderNumber ? 3 : 1} event={event}>
            <section className="space-y-4 rounded-xl border border-[#ebdfe3] bg-white p-5 sm:p-7">
                <h1 className="text-2xl font-semibold tracking-tight text-neutral-950">{title}</h1>
                <p className="max-w-lg text-sm leading-6 text-neutral-600">{description}</p>
                {orderNumber && (
                    <p className="text-sm text-neutral-600">
                        Orden <span className="font-mono wrap-anywhere">{orderNumber}</span>
                    </p>
                )}
                <div className="flex flex-wrap gap-3">
                    {retryHref && (
                        <a className={buttonVariants()} href={retryHref}>
                            Volver a consultar
                        </a>
                    )}
                    <Link
                        className={buttonVariants({ variant: "outline" })}
                        href={event ? `/eventos/${encodeURIComponent(event.slug)}` : "/"}
                    >
                        {event ? "Ver ficha del evento" : "Explorar eventos"}
                    </Link>
                </div>
            </section>
        </CheckoutShell>
    );
}
