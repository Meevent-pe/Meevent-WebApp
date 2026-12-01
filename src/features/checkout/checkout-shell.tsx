import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { cn } from "@/shared/lib/utils";

export function CheckoutShell({
    step,
    event,
    paymentRequired = true,
    children,
}: {
    step: 1 | 2 | 3;
    event?: { slug: string; title: string } | null;
    paymentRequired?: boolean;
    children: ReactNode;
}) {
    const steps = paymentRequired
        ? [
              { step: 1, label: "Datos y entradas" },
              { step: 2, label: "Pago" },
              { step: 3, label: "Resultado" },
          ]
        : [
              { step: 1, label: "Datos y entradas" },
              { step: 3, label: "Resultado" },
          ];

    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="min-h-screen bg-[#fbf8f9] text-[#291820]"
        >
            <header className="border-b border-[#ebdfe3] bg-white">
                <div className="mx-auto flex min-h-16 max-w-[73rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/"
                        className="text-meevent-primary w-28"
                        aria-label="Meevent, inicio"
                    >
                        <MeeventLogo />
                    </Link>
                    {event && (
                        <Link
                            href={`/eventos/${encodeURIComponent(event.slug)}`}
                            className="text-meevent-ink inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                        >
                            <ArrowLeft aria-hidden="true" className="size-4" /> Volver al evento
                        </Link>
                    )}
                </div>
            </header>
            <div className="mx-auto max-w-[73rem] space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8">
                <nav
                    aria-label="Progreso de la compra"
                    className="rounded-xl border border-[#ebdfe3] bg-white p-2.5"
                >
                    <ol
                        className={cn(
                            "grid gap-1 sm:gap-2",
                            paymentRequired ? "grid-cols-3" : "grid-cols-2"
                        )}
                    >
                        {steps.map(({ label, step: itemStep }, index) => {
                            const current = itemStep === step;
                            const completed = itemStep < step;
                            return (
                                <li
                                    key={label}
                                    aria-current={current ? "step" : undefined}
                                    className={cn(
                                        "flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-2 text-xs sm:gap-2 sm:px-3 sm:text-sm",
                                        current
                                            ? "text-meevent-ink bg-rose-50 font-semibold"
                                            : "text-neutral-600"
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "grid size-6 shrink-0 place-items-center rounded-full font-semibold",
                                            current
                                                ? "bg-meevent-ink text-white"
                                                : "bg-neutral-100 text-neutral-700"
                                        )}
                                    >
                                        {completed ? (
                                            <Check aria-hidden="true" className="size-3.5" />
                                        ) : (
                                            index + 1
                                        )}
                                    </span>
                                    <span>{label}</span>
                                </li>
                            );
                        })}
                    </ol>
                </nav>
                {children}
            </div>
        </main>
    );
}
