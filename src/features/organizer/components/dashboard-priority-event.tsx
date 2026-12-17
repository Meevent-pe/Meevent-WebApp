import {
    ArrowRight,
    CalendarDays,
    ChartNoAxesColumn,
    FilePenLine,
    MapPin,
    ScanLine,
    Ticket,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import type {
    Attendance,
    OrganizerEventPayout,
    Sales,
} from "@/features/organizer/server/results-api.server";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { organizerPayoutStatusLabel } from "./event-payout-summary";

const dateTime = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Lima",
});
const number = new Intl.NumberFormat("es-PE");
const money = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const metricsClass = "max-w-sm rounded-lg border border-rose-100 bg-white/80 p-3";

const phases = {
    checkIn: { label: "Ingreso abierto", action: "Escanear QR", icon: ScanLine },
    upcoming: { label: "Próximo evento", action: "Ver pedidos", icon: Ticket },
    finished: {
        label: "Último evento finalizado",
        action: "Ver resultados",
        icon: ChartNoAxesColumn,
    },
    draft: { label: "Siguiente paso", action: "Continuar borrador", icon: FilePenLine },
} as const;

export function DashboardPriorityEvent({
    event,
    phase,
    today,
    draftAction,
    sales,
    attendance,
    payout,
}: {
    event: EventResponseDto;
    phase: keyof typeof phases;
    today?: boolean;
    draftAction?: string;
    sales?: Sales | null;
    attendance?: Attendance | null;
    payout?: OrganizerEventPayout | null;
}) {
    const { label, action, icon: Icon } = phases[phase];
    const href = `/organizador/eventos/${event.id}`;
    const location = event.venueName || event.address;
    const actionHref = {
        checkIn: "/organizador/escanear",
        upcoming: `${href}/pedidos`,
        finished: `${href}/resultados`,
        draft: href,
    }[phase];
    const capacity = sales?.ticketTypes
        .filter(({ isActive }) => isActive !== false)
        .reduce((sum, { quantityAvailable }) => sum + quantityAvailable, 0);
    const admitted = attendance?.totalAttendees ?? 0;
    const eligible = attendance?.eligibleTickets ?? 0;
    const metrics =
        phase === "upcoming" && sales
            ? [
                  {
                      title: "Entradas adquiridas",
                      value: number.format(
                          sales.web.paidTickets + sales.web.freeTickets + sales.door.tickets
                      ),
                  },
                  { title: "Cupos disponibles", value: number.format(capacity ?? 0) },
              ]
            : phase === "finished"
              ? [
                    ...(sales
                        ? [
                              {
                                  title: "Recaudación bruta",
                                  value: money.format(
                                      (sales.web.grossTicketSalesCents + sales.door.amountCents) /
                                          100
                                  ),
                              },
                          ]
                        : []),
                    ...(attendance?.attendanceFinal
                        ? [{ title: "Asistencias", value: number.format(admitted) }]
                        : []),
                ]
              : [];

    return (
        <section
            aria-labelledby="dashboard-priority-title"
            className="isolate grid overflow-hidden rounded-xl border border-rose-100 bg-linear-to-br from-white via-white to-rose-50 text-neutral-950 @4xl/overview:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]"
        >
            {event.bannerUrl ? (
                <div className="relative order-first aspect-[2.4/1] min-w-0 overflow-hidden bg-rose-50 @4xl/overview:order-last @4xl/overview:aspect-auto">
                    <Image
                        src={event.bannerUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1200px) 40vw, 100vw"
                        className="object-cover"
                    />
                </div>
            ) : (
                <div
                    className="text-meevent-ink/45 order-last hidden place-items-center border-l border-rose-100 bg-rose-50/70 @4xl/overview:grid"
                    aria-hidden="true"
                >
                    <Icon className="size-20" strokeWidth={1.1} />
                </div>
            )}
            <div className="min-w-0 space-y-4 px-4 py-5 sm:px-6 sm:py-6 @4xl/overview:px-7">
                <div className="space-y-2">
                    <Badge
                        variant="outline"
                        className="text-meevent-ink border-rose-200 bg-rose-50"
                    >
                        <Icon aria-hidden="true" />
                        {phase === "upcoming" && today ? "Evento de hoy" : label}
                    </Badge>
                    <h2
                        id="dashboard-priority-title"
                        className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere sm:text-3xl"
                    >
                        {event.title}
                    </h2>
                    <div className="flex flex-wrap items-start gap-x-4 gap-y-1 text-sm text-neutral-700">
                        {event.startsAt && (
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays
                                    className="text-meevent-ink size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <time dateTime={event.startsAt}>
                                    {dateTime.format(new Date(event.startsAt))}
                                </time>
                            </span>
                        )}
                        {location && (
                            <span className="inline-flex min-w-0 items-start gap-1.5">
                                <MapPin
                                    className="text-meevent-ink mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="wrap-anywhere">{location}</span>
                            </span>
                        )}
                    </div>
                </div>
                {phase === "checkIn" &&
                    (attendance ? (
                        <div className={cn(metricsClass, "space-y-2")}>
                            <p className="text-sm text-neutral-700">
                                <strong className="text-lg font-semibold text-neutral-950 tabular-nums">
                                    {number.format(admitted)}
                                </strong>
                                {" de "}
                                {number.format(eligible)} entradas habilitadas ingresaron
                            </p>
                            {eligible > 0 && (
                                <progress
                                    aria-label="Proporción de entradas que ingresaron"
                                    value={Math.min(admitted, eligible)}
                                    max={eligible}
                                    className="accent-meevent-ink [&::-webkit-progress-value]:bg-meevent-ink block h-1.5 w-full overflow-hidden rounded-full bg-rose-100 [&::-webkit-progress-bar]:bg-rose-100 [&::-webkit-progress-value]:rounded-full"
                                />
                            )}
                        </div>
                    ) : (
                        <p className="text-sm text-neutral-700">
                            Consulta el registro desde la lista de puerta.
                        </p>
                    ))}
                {metrics.length > 0 && (
                    <dl className={cn(metricsClass, "grid grid-cols-2 gap-3")}>
                        {metrics.map(({ title, value }) => (
                            <div key={title} className="min-w-0">
                                <dt className="text-xs text-neutral-600">{title}</dt>
                                <dd className="mt-0.5 text-lg font-semibold wrap-anywhere tabular-nums">
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
                {phase === "finished" && payout && (
                    <p className="text-sm text-neutral-700">
                        {organizerPayoutStatusLabel(payout.status)}
                    </p>
                )}
                {phase === "upcoming" && event.salesPaused && (
                    <p className="text-meevent-ink text-sm font-medium">Ventas pausadas</p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={actionHref}
                        aria-label={phase === "upcoming" ? `Pedidos de ${event.title}` : undefined}
                        className={cn(
                            buttonVariants(),
                            "bg-meevent-ink hover:bg-meevent-ink/90 text-white focus-visible:ring-rose-300"
                        )}
                    >
                        {phase === "draft" ? (draftAction ?? action) : action}
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    {phase !== "draft" && (
                        <Link
                            href={phase === "checkIn" ? `${href}/ingreso` : href}
                            className={cn(
                                buttonVariants({ variant: "ghost" }),
                                "text-meevent-ink hover:bg-rose-50 focus-visible:ring-rose-300"
                            )}
                        >
                            {phase === "checkIn" ? "Lista de puerta" : "Administrar evento"}
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}
