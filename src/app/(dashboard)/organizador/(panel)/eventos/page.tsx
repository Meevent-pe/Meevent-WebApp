import {
    ArrowRight,
    BarChart3,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    MapPin,
    Plus,
    ScanLine,
    Ticket,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getSession } from "@/features/auth/session.server";
import { eventApi } from "@/features/events/server/event-api.server";
import type { EventResponseDto, EventStatus } from "@/features/events/types/event-api.types";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import { EventListStatusSelect } from "@/features/organizer/components/event-list-status-select";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { Badge } from "@/shared/components/ui/badge";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/shared/components/ui/empty";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export const metadata: Metadata = {
    title: "Mis eventos | Meevent",
    robots: { index: false, follow: false },
};

const createEventHref = "/organizador/eventos/nuevo";
const layoutColumns =
    "@4xl/events:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_minmax(0,.7fr)_11rem]";
const statuses: { label: string; value?: EventStatus }[] = [
    { label: "Todos" },
    { label: "Borradores", value: "DRAFT" },
    { label: "Publicados", value: "PUBLISHED" },
    { label: "Cancelados", value: "CANCELLED" },
    { label: "Cerrados", value: "CLOSED" },
];

const badgeColors: Record<EventStatus, string> = {
    DRAFT: "border-neutral-200 bg-neutral-50 text-neutral-700",
    PUBLISHED: "border-rose-100 bg-rose-50 text-meevent-ink",
    CANCELLED: "border-red-100 bg-red-50 text-red-800",
    CLOSED: "border-neutral-200 bg-neutral-100 text-neutral-700",
};

const eventDate = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Lima",
});
const eventCount = new Intl.NumberFormat("es-PE");

function eventsHref(page: number, status?: EventStatus) {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (status) params.set("status", status);
    const query = params.toString();
    return `/organizador/eventos${query ? `?${query}` : ""}`;
}

function EventListRow({ event }: { event: EventResponseDto }) {
    const href = `/organizador/eventos/${event.id}`;
    const liveOperations = event.status === "PUBLISHED" && event.situation !== "FINISHED";
    const reviewVisible = ["PENDING", "IN_REVIEW", "REJECTED", "REVOKED"].includes(
        event.reviewStatus
    );
    const statusDetail = reviewVisible
        ? event.reviewStatus === "PENDING"
            ? "Revisión pendiente"
            : workflowLabel(event.reviewStatus)
        : liveOperations && event.salesPaused
          ? "Ventas pausadas"
          : event.status === "PUBLISHED" && ["ONGOING", "FINISHED"].includes(event.situation)
            ? workflowLabel(event.situation)
            : null;
    const action =
        event.status === "DRAFT"
            ? event.editable && !reviewVisible
                ? "Continuar borrador"
                : "Revisar estado"
            : "Administrar";
    const shortcuts = !event.firstPublishedAt
        ? []
        : liveOperations
          ? [
                { path: "pedidos", label: "Pedidos", icon: Ticket },
                { path: "ingreso", label: "Ingreso", icon: ScanLine },
            ]
          : [{ path: "resultados", label: "Resultados", icon: BarChart3 }];

    return (
        <li className="min-w-0">
            <Card
                className={cn(
                    "grid h-full min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 rounded-lg border-neutral-200 bg-white p-3.5 shadow-none transition-colors @4xl/events:items-center @4xl/events:gap-x-5 @4xl/events:rounded-none @4xl/events:border-0 @4xl/events:px-5 @4xl/events:py-4 @4xl/events:hover:bg-rose-50/25",
                    layoutColumns
                )}
            >
                <div className="col-span-full flex min-w-0 items-center gap-3 @4xl/events:col-span-1">
                    <div className="relative grid h-14 w-[5.25rem] shrink-0 place-items-center overflow-hidden rounded-md border border-rose-100 bg-rose-50 @4xl/events:h-16 @4xl/events:w-24">
                        {event.bannerUrl ? (
                            <Image
                                src={event.bannerUrl}
                                alt=""
                                fill
                                sizes="96px"
                                className="object-cover"
                            />
                        ) : (
                            <CalendarDays className="text-meevent-ink size-5" aria-hidden="true" />
                        )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                        <h2 className="text-base leading-snug font-semibold tracking-tight wrap-anywhere text-neutral-950">
                            <Link
                                href={href}
                                className="hover:text-meevent-ink focus-visible:outline-meevent-ink focus-visible:outline-2"
                            >
                                {event.title}
                            </Link>
                        </h2>
                        {shortcuts.length > 0 && (
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                {shortcuts.map(({ path, label, icon: Icon }) => (
                                    <Link
                                        key={path}
                                        href={`${href}/${path}`}
                                        prefetch={false}
                                        aria-label={`${label} de ${event.title}`}
                                        className="hover:text-meevent-ink focus-visible:outline-meevent-ink inline-flex min-h-7 items-center gap-1 text-xs font-medium text-neutral-600 hover:underline focus-visible:outline-2"
                                    >
                                        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                                        {label}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                <div className="col-span-full min-w-0 space-y-1.5 text-sm @4xl/events:col-span-1">
                    <p className="flex items-start gap-2 text-neutral-800">
                        <CalendarDays
                            className="text-meevent-ink mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        {event.startsAt ? (
                            <time dateTime={event.startsAt}>
                                {eventDate.format(new Date(event.startsAt))}
                            </time>
                        ) : (
                            "Fecha por completar"
                        )}
                    </p>
                    <p className="flex items-start gap-2 text-neutral-600">
                        <MapPin
                            className="text-meevent-ink mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span className="wrap-anywhere">
                            {event.venueName ?? event.address ?? "Ubicación por completar"}
                        </span>
                    </p>
                </div>
                <div className="min-w-0 space-y-1 self-center">
                    <Badge variant="outline" className={badgeColors[event.status]}>
                        {workflowLabel(event.status)}
                    </Badge>
                    {statusDetail && (
                        <Badge
                            variant="outline"
                            className={cn(
                                "ml-1 whitespace-normal",
                                reviewVisible && event.reviewStatus !== "REJECTED"
                                    ? "border-amber-200 bg-amber-50 text-amber-900"
                                    : "text-meevent-ink border-rose-200 bg-rose-50"
                            )}
                        >
                            {statusDetail}
                        </Badge>
                    )}
                </div>
                <Link
                    href={href}
                    aria-label={`${action}: ${event.title}`}
                    className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "text-meevent-ink self-center border-rose-100 hover:border-rose-200 hover:bg-rose-50 @4xl/events:justify-self-end"
                    )}
                >
                    {action}
                    <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
            </Card>
        </li>
    );
}

function EventsListSkeleton() {
    return (
        <div aria-busy="true" className="space-y-2.5">
            <p role="status" className="sr-only">
                Cargando eventos…
            </p>
            <Card aria-hidden="true" className="gap-0 border-neutral-200 bg-white py-0 shadow-none">
                {[0, 1, 2, 3].map((index) => (
                    <div
                        key={index}
                        className="flex items-center gap-3 border-b border-neutral-100 p-4 last:border-b-0 sm:gap-5"
                    >
                        <Skeleton className="h-14 w-20 shrink-0" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <Skeleton className="h-4 w-44 max-w-full" />
                            <Skeleton className="h-3 w-28 max-w-full" />
                        </div>
                        <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
                        <Skeleton className="hidden h-9 w-28 shrink-0 sm:block" />
                    </div>
                ))}
            </Card>
        </div>
    );
}

interface OrganizerEventsPageProps {
    searchParams: Promise<{ created?: string; page?: string; status?: string }>;
}

export default async function OrganizerEventsPage({ searchParams }: OrganizerEventsPageProps) {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/organizador/eventos");

    const params = await searchParams;
    const status = statuses.find((filter) => filter.value === params.status)?.value;
    const filters = statuses.map((filter) => ({
        label: filter.label,
        href: eventsHref(1, filter.value),
        active: filter.value === status,
    }));

    return (
        <div className="@container/events min-w-0 space-y-4 sm:space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-3">
                    <span className="text-meevent-ink grid size-8 shrink-0 place-items-center rounded-lg bg-rose-100/75 sm:size-11">
                        <CalendarDays className="size-4 sm:size-5" aria-hidden="true" />
                    </span>
                    <h1 className="text-2xl leading-tight font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                        Mis eventos
                    </h1>
                </div>
                <Link
                    href={createEventHref}
                    className={cn(
                        buttonVariants(),
                        "bg-meevent-ink hover:bg-meevent-ink/90 px-3 sm:px-4"
                    )}
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Crear evento
                </Link>
            </header>

            {params.created === "1" && (
                <FormAlert type="success" message="Tu evento se guardó como borrador." />
            )}

            <div className="hidden min-w-0 border-b border-neutral-200 @lg/events:block">
                <nav className="flex flex-wrap gap-1" aria-label="Filtrar eventos por estado">
                    {filters.map(({ label, href, active }) => (
                        <Link
                            key={href}
                            href={href}
                            scroll={false}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                                "focus-visible:outline-meevent-ink inline-flex min-h-10 items-center rounded-t-md border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px]",
                                active
                                    ? "border-meevent-ink text-meevent-ink"
                                    : "border-transparent text-neutral-700 hover:bg-neutral-100"
                            )}
                        >
                            {label}
                        </Link>
                    ))}
                </nav>
            </div>
            <div className="@lg/events:hidden">
                <EventListStatusSelect current={eventsHref(1, status)} options={filters} />
            </div>

            <Suspense
                key={`${params.page ?? ""}-${status ?? ""}`}
                fallback={<EventsListSkeleton />}
            >
                <OrganizerEventList
                    token={session.accessToken}
                    requestedPage={params.page}
                    status={status}
                />
            </Suspense>
        </div>
    );
}

async function OrganizerEventList({
    token,
    requestedPage,
    status,
}: {
    token: string;
    requestedPage?: string;
    status?: EventStatus;
}) {
    const pageNumber = Number(requestedPage ?? "1");
    const page =
        Number.isSafeInteger(pageNumber) && pageNumber > 0 && pageNumber <= 2147483647
            ? pageNumber - 1
            : 0;
    const eventPage = await eventApi.list(token, page, 10, status).catch(() => null);

    if (!eventPage) {
        return (
            <Card className="gap-3 border-neutral-200 bg-white p-4 shadow-none">
                <FormAlert type="error" message="No se pudieron cargar tus eventos." />
                <a
                    href={eventsHref(page + 1, status)}
                    className={cn(buttonVariants({ variant: "outline" }), "self-start")}
                >
                    Reintentar
                </a>
            </Card>
        );
    }

    const { content, totalElements, totalPages, number, size, first, last } = eventPage;
    if (content.length === 0) {
        const outOfRange = totalElements > 0;
        return (
            <Empty className="border border-neutral-200 bg-white">
                <EmptyHeader>
                    <EmptyMedia variant="icon" className="text-meevent-ink bg-rose-50">
                        <CalendarDays className="size-5" aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>
                        {outOfRange
                            ? "Esta página no tiene eventos"
                            : status
                              ? "No hay eventos con este estado"
                              : "Aún no tienes eventos"}
                    </EmptyTitle>
                    {!outOfRange && !status && (
                        <EmptyDescription>
                            Tu primer evento se guardará como borrador hasta que lo publiques.
                        </EmptyDescription>
                    )}
                </EmptyHeader>
                <EmptyContent>
                    <Link
                        href={
                            outOfRange
                                ? eventsHref(1, status)
                                : status
                                  ? eventsHref(1)
                                  : createEventHref
                        }
                        className={buttonVariants({
                            variant: status || outOfRange ? "outline" : "default",
                        })}
                    >
                        {outOfRange
                            ? "Ir a la primera página"
                            : status
                              ? "Ver todos los eventos"
                              : "Crear mi primer evento"}
                    </Link>
                </EmptyContent>
            </Empty>
        );
    }

    return (
        <section aria-label="Listado de eventos" className="min-w-0 space-y-2.5">
            <div className="@4xl/events:overflow-hidden @4xl/events:rounded-lg @4xl/events:border @4xl/events:border-neutral-200 @4xl/events:bg-white">
                <div
                    aria-hidden="true"
                    className={cn(
                        "hidden gap-5 border-b border-neutral-200 bg-neutral-50 px-5 py-3 text-xs font-semibold text-neutral-600 @4xl/events:grid",
                        layoutColumns
                    )}
                >
                    <span className="flex items-center gap-2">
                        Evento{" "}
                        <Badge variant="outline" className="bg-white font-normal">
                            {eventCount.format(totalElements)}
                        </Badge>
                    </span>
                    <span>Fecha y ubicación</span>
                    <span>Estado</span>
                    <span className="text-right">Acciones</span>
                </div>
                <ul className="grid gap-2.5 @2xl/events:grid-cols-2 @4xl/events:grid-cols-1 @4xl/events:gap-0 @4xl/events:divide-y @4xl/events:divide-neutral-200">
                    {content.map((event) => (
                        <EventListRow key={event.id} event={event} />
                    ))}
                </ul>
                {totalPages > 1 && (
                    <nav
                        aria-label="Paginación de eventos"
                        className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 @4xl/events:mt-0 @4xl/events:rounded-none @4xl/events:border-0 @4xl/events:border-t @4xl/events:px-5"
                    >
                        <p className="text-sm text-neutral-600 tabular-nums">
                            {eventCount.format(number * size + 1)}–
                            {eventCount.format(number * size + content.length)} de{" "}
                            {eventCount.format(totalElements)}
                        </p>
                        <div className="flex items-center gap-1.5">
                            {[
                                {
                                    label: "Página anterior",
                                    Icon: ChevronLeft,
                                    disabled: first,
                                    page: number,
                                },
                                {
                                    label: "Página siguiente",
                                    Icon: ChevronRight,
                                    disabled: last,
                                    page: number + 2,
                                },
                            ].map(({ label, Icon, disabled, page }) =>
                                disabled ? (
                                    <Button
                                        key={label}
                                        variant="outline"
                                        size="sm"
                                        className="size-9 p-0"
                                        aria-label={label}
                                        disabled
                                    >
                                        <Icon className="size-4" aria-hidden="true" />
                                    </Button>
                                ) : (
                                    <Link
                                        key={label}
                                        href={eventsHref(page, status)}
                                        aria-label={label}
                                        className={cn(
                                            buttonVariants({ variant: "outline", size: "sm" }),
                                            "size-9 p-0"
                                        )}
                                    >
                                        <Icon className="size-4" aria-hidden="true" />
                                    </Link>
                                )
                            )}
                        </div>
                    </nav>
                )}
            </div>
        </section>
    );
}
