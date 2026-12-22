import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin, Ticket } from "lucide-react";

import { displayDate, soles } from "@/features/admissions/lib/view";
import { cn } from "@/shared/lib/utils";
import { EventAgeBadge } from "@/features/events/components/event-age-badge";
import type { CatalogCard as CatalogCardData } from "./contracts";

const availability = {
    ON_SALE: { label: "Entradas disponibles", tone: "bg-emerald-600" },
    COMING_SOON: { label: "Venta próxima", tone: "bg-amber-600" },
    SOLD_OUT: { label: "Agotado", tone: "bg-neutral-500" },
    SALES_ENDED: { label: "Venta cerrada", tone: "bg-neutral-500" },
};

export function catalogEventDate(event: CatalogCardData) {
    try {
        return displayDate(event.startsAt, event.timezone);
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return displayDate(event.startsAt);
    }
}

export function CatalogCard({
    event,
    storefront = false,
}: {
    event: CatalogCardData;
    storefront?: boolean;
}) {
    const status = availability[event.availability];
    const cover = event.squareImageUrl ?? event.bannerUrl;
    const location = [event.venueName, event.city?.name].filter(Boolean).join(" · ");
    const price = event.availability === "ON_SALE" ? event.priceFromCents : null;

    return (
        <article className="group relative min-w-0">
            <Link
                href={"/eventos/" + event.slug}
                className={cn(
                    "group/link focus-visible:outline-meevent-ink flex h-full flex-col focus-visible:outline-2",
                    storefront
                        ? "rounded-lg border border-[#eee2e6] bg-white transition-[border-color,box-shadow] hover:border-[#e4b8c5] hover:shadow-[0_8px_24px_#44203312] focus-visible:-outline-offset-2 motion-reduce:transition-none"
                        : "rounded-2xl focus-visible:outline-offset-4"
                )}
            >
                <div
                    className={cn(
                        "relative isolate flex items-end overflow-hidden bg-[#f8e3e8]",
                        storefront
                            ? "aspect-square rounded-t-lg"
                            : "aspect-[2/1] rounded-2xl sm:aspect-video"
                    )}
                >
                    {event.adultsOnly && <EventAgeBadge className="absolute top-2 right-2 z-10" />}
                    {cover ? (
                        <Image
                            src={cover}
                            fill
                            sizes={
                                storefront
                                    ? "(min-width: 1376px) 255px, (min-width: 1024px) 22vw, 50vw"
                                    : "(min-width: 1280px) 390px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            }
                            alt=""
                            className={
                                storefront
                                    ? "object-contain"
                                    : "object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                            }
                        />
                    ) : (
                        <div className="absolute inset-0 isolate flex items-end bg-linear-to-br from-[#fbeee8] to-[#f4dce6] p-4 sm:p-5">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute -top-14 -right-14 -z-10 size-56 rounded-full border border-[#c86c89]/25 shadow-[0_0_0_1.6rem_#c86c8912,0_0_0_3.3rem_#c86c890c,0_0_0_5rem_#c86c8908]"
                            />
                            {storefront ? (
                                <Ticket
                                    className="text-meevent-ink absolute inset-0 m-auto size-10"
                                    aria-hidden="true"
                                />
                            ) : (
                                <p className="text-meevent-ink max-w-full truncate text-lg font-semibold tracking-tight">
                                    {event.category.name}
                                </p>
                            )}
                        </div>
                    )}
                </div>
                <div
                    className={cn(
                        "flex flex-col",
                        storefront
                            ? "h-[9.5rem] shrink-0 gap-2 px-2.5 py-2.5 sm:px-3"
                            : "flex-1 gap-3 px-0.5 pt-3.5 pb-2"
                    )}
                >
                    <div className="space-y-1">
                        {!storefront && cover && (
                            <p className="text-meevent-ink text-xs font-semibold">
                                {event.category.name}
                            </p>
                        )}
                        <h3
                            className={cn(
                                "group-hover/link:text-meevent-ink line-clamp-2 leading-tight font-bold tracking-tight wrap-anywhere text-[#291820] transition-colors",
                                storefront ? "min-h-9 text-sm sm:min-h-10 sm:text-base" : "text-xl"
                            )}
                        >
                            {event.title}
                        </h3>
                    </div>
                    <dl
                        className={cn(
                            "text-neutral-700",
                            storefront ? "space-y-1 text-xs" : "space-y-1.5 text-sm"
                        )}
                    >
                        <div className="flex items-start gap-2">
                            <dt>
                                <CalendarDays
                                    className={cn(
                                        "text-meevent-ink mt-0.5",
                                        storefront ? "size-3.5" : "size-4"
                                    )}
                                    aria-hidden="true"
                                />
                                <span className="sr-only">Fecha</span>
                            </dt>
                            <dd className={cn(storefront && "line-clamp-2")}>
                                <time dateTime={event.startsAt}>{catalogEventDate(event)}</time>
                            </dd>
                        </div>
                        {location && (
                            <div className="flex items-start gap-2">
                                <dt>
                                    <MapPin
                                        className={cn(
                                            "text-meevent-ink mt-0.5",
                                            storefront ? "size-3.5" : "size-4"
                                        )}
                                        aria-hidden="true"
                                    />
                                    <span className="sr-only">Ubicación</span>
                                </dt>
                                <dd
                                    className={cn(
                                        "wrap-anywhere",
                                        storefront ? "line-clamp-1" : "line-clamp-2"
                                    )}
                                >
                                    {location}
                                </dd>
                            </div>
                        )}
                    </dl>
                    <div
                        className={cn(
                            "mt-auto flex min-w-0 items-center justify-between gap-2",
                            storefront ? "pt-1" : "border-t border-neutral-200 pt-3"
                        )}
                    >
                        <div className="min-w-0">
                            {price !== null && (
                                <p
                                    className={cn(
                                        "text-sm font-semibold tabular-nums",
                                        storefront ? "text-meevent-ink" : "text-[#291820]"
                                    )}
                                >
                                    {price === 0 ? "Gratis" : "Desde " + soles(price)}
                                </p>
                            )}
                            {(!storefront || price === null) && (
                                <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "size-1.5 shrink-0 rounded-full",
                                            status.tone
                                        )}
                                    />
                                    {status.label}
                                </p>
                            )}
                        </div>
                        {!storefront && (
                            <span className="text-meevent-ink group-hover:bg-meevent-ink grid size-9 shrink-0 place-items-center rounded-full border border-rose-100 bg-rose-50 transition-colors group-hover:text-white">
                                <ArrowUpRight className="size-4" aria-hidden="true" />
                            </span>
                        )}
                    </div>
                </div>
            </Link>
        </article>
    );
}
