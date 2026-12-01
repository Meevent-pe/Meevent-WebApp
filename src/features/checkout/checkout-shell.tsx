import Link from "next/link";
import type { ReactNode } from "react";

export function CheckoutShell({
    step,
    event,
    children,
}: {
    step: 1 | 2 | 3;
    event?: { slug: string; title: string } | null;
    children: ReactNode;
}) {
    return (
        <main className="mx-auto max-w-2xl space-y-6 px-5 py-8 sm:py-12">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <Link href="/" className="text-meevent-primary text-2xl font-bold">
                    meevent
                </Link>
                {event && (
                    <Link href={`/eventos/${event.slug}`} className="text-sm underline">
                        Volver al evento
                    </Link>
                )}
            </header>
            <nav aria-label="Progreso de la compra">
                <ol className="flex gap-3 text-sm">
                    {["Datos y entradas", "Pago", "Resultado"].map((label, index) => (
                        <li
                            key={label}
                            aria-current={index + 1 === step ? "step" : undefined}
                            className={
                                index + 1 === step
                                    ? "text-meevent-ink font-semibold"
                                    : "text-neutral-500"
                            }
                        >
                            {index + 1}. {label}
                        </li>
                    ))}
                </ol>
            </nav>
            {step > 1 && event?.title && <p className="text-sm text-neutral-600">{event.title}</p>}
            {children}
        </main>
    );
}
