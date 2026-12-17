import Image from "next/image";
import { CalendarDays, MapPin, Ticket } from "lucide-react";

import { displayDate, soles } from "@/features/admissions/lib/view";
import { EVENT_BANNER_ASPECT_RATIO } from "@/features/events/constants/event-banner.constants";

export type CheckoutEventDetails = {
    title: string;
    bannerUrl?: string | null;
    startsAt?: string | null;
    location?: string | null;
};

export const checkoutColumns =
    "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)] lg:gap-x-6";

export function CheckoutSummary({
    event,
    items,
    totalCents,
    estimated = false,
    orderNumber,
    className,
}: {
    event?: CheckoutEventDetails | null;
    items?: { id: number; name: string; quantity: number; unitPriceCents: number }[];
    totalCents: number;
    estimated?: boolean;
    orderNumber?: string;
    className?: string;
}) {
    const count = items?.reduce((sum, item) => sum + item.quantity, 0);
    return (
        <aside
            aria-label={estimated ? "Resumen de la reserva" : "Resumen del pedido"}
            className={className}
        >
            <div className="overflow-hidden rounded-xl border border-[#ebdfe3] bg-white shadow-xs">
                <h2 className="flex items-center gap-2.5 border-b border-[#f1e6ea] px-4 py-3.5 text-base font-semibold text-[#291820] sm:px-5">
                    <Ticket className="text-meevent-ink size-4 shrink-0" aria-hidden="true" />
                    {estimated ? "Resumen de la reserva" : "Resumen del pedido"}
                </h2>
                {event?.title && (
                    <div className="border-b border-[#f1e6ea]">
                        {event.bannerUrl && (
                            <div
                                className="relative overflow-hidden bg-rose-50"
                                style={{ aspectRatio: EVENT_BANNER_ASPECT_RATIO }}
                            >
                                <Image
                                    src={event.bannerUrl}
                                    fill
                                    sizes="(min-width: 1024px) 352px, (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"
                                    alt=""
                                    className="object-cover"
                                />
                            </div>
                        )}
                        <div className="min-w-0 space-y-1 px-4 py-4 text-xs text-neutral-600 sm:px-5">
                            <p className="text-sm font-semibold wrap-anywhere text-[#291820]">
                                {event.title}
                            </p>
                            {event.startsAt && (
                                <p className="flex items-start gap-1.5">
                                    <CalendarDays
                                        className="text-meevent-ink mt-px size-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <time dateTime={event.startsAt}>
                                        {displayDate(event.startsAt)}
                                    </time>
                                </p>
                            )}
                            {event.location && (
                                <p className="flex items-start gap-1.5 wrap-anywhere">
                                    <MapPin
                                        className="text-meevent-ink mt-px size-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    {event.location}
                                </p>
                            )}
                        </div>
                    </div>
                )}
                {Boolean(items?.length) && (
                    <ul className="divide-y divide-[#f1e6ea] px-4 py-1 sm:px-5">
                        {items?.map((item) => (
                            <li
                                key={item.id}
                                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 py-3 text-sm"
                            >
                                <span className="text-meevent-ink min-w-7 rounded bg-rose-50 px-1 py-0.5 text-center text-xs font-semibold tabular-nums">
                                    {item.quantity} ×
                                </span>
                                <span className="leading-snug font-medium wrap-anywhere text-[#291820]">
                                    {item.name}
                                </span>
                                <span className="shrink-0 text-right font-semibold whitespace-nowrap tabular-nums">
                                    {item.unitPriceCents
                                        ? soles(item.unitPriceCents * item.quantity)
                                        : "Gratis"}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                {estimated && !count && (
                    <p className="px-4 py-3 text-sm text-neutral-600 sm:px-5">
                        Selecciona una entrada para empezar.
                    </p>
                )}
                <div
                    aria-live={estimated ? "polite" : undefined}
                    className="flex items-center justify-between gap-2 border-t border-[#f2dce3] bg-[#fdf3f6] px-4 py-3.5 sm:px-5"
                >
                    <div className="text-sm font-semibold text-[#291820]">
                        {estimated ? "Total estimado" : "Total de la reserva"}
                        {Boolean(count) && (
                            <span className="block text-xs font-normal text-neutral-600">
                                {count} {count === 1 ? "entrada" : "entradas"}
                            </span>
                        )}
                    </div>
                    <p className="text-meevent-ink text-xl font-bold whitespace-nowrap tabular-nums">
                        {totalCents === 0 && (count || !estimated) ? "Gratis" : soles(totalCents)}
                    </p>
                </div>
                {orderNumber && (
                    <p className="border-t border-[#f1e6ea] px-4 py-3 text-xs text-neutral-600 sm:px-5">
                        Orden{" "}
                        <span className="ml-1 font-mono font-medium break-all text-[#291820]">
                            {orderNumber}
                        </span>
                    </p>
                )}
            </div>
        </aside>
    );
}
