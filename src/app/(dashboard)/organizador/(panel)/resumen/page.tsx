import {
    ArrowRight,
    Banknote,
    CalendarDays,
    CalendarPlus,
    CalendarRange,
    ChartNoAxesColumn,
    ChevronRight,
    CircleAlert,
    ClipboardCheck,
    ClipboardList,
    Clock3,
    FilePenLine,
    LayoutDashboard,
    MapPin,
    Plus,
    ScanLine,
    Ticket,
    type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache, Suspense, type ReactNode } from "react";

import { getSession } from "@/features/auth/session.server";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import { eventApi } from "@/features/events/server/event-api.server";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { DashboardPriorityEvent } from "@/features/organizer/components/dashboard-priority-event";
import {
    readDashboardAgenda,
    readDashboardCheckIn,
} from "@/features/organizer/server/dashboard-agenda.server";
import { resultsApi } from "@/features/organizer/server/results-api.server";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from "@/shared/components/ui/empty";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export const metadata: Metadata = {
    title: "Resumen del organizador | Meevent",
    robots: { index: false, follow: false },
};

const eventsHref = "/organizador/eventos";
const createHref = `${eventsHref}/nuevo`;
const draftsHref = `${eventsHref}?status=DRAFT`;
const publishedHref = `${eventsHref}?status=PUBLISHED`;
const peruTimeZone = "America/Lima";
const money = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const dateHeading = new Intl.DateTimeFormat("es-PE", { dateStyle: "full", timeZone: peruTimeZone });
const dateKey = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: peruTimeZone,
});
const eventDate = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: peruTimeZone });
const eventTime = new Intl.DateTimeFormat("es-PE", { timeStyle: "short", timeZone: peruTimeZone });
const eventDay = new Intl.DateTimeFormat("es-PE", { day: "numeric", timeZone: peruTimeZone });
const eventMonth = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: peruTimeZone });
const readOverviewSales = cache(resultsApi.sales);
const readOverviewPayout = cache((token: string, id: number) =>
    resultsApi.payout(token, id).catch(() => null)
);
const panelClass = "min-w-0 gap-0 rounded-lg border-neutral-200 bg-white py-0 shadow-none";
const activityPanelClass = "min-h-44 max-h-80 overflow-hidden";
const activityListClass = "min-h-0 divide-y divide-neutral-100 overflow-y-auto";
const iconClass = "text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50";
const textLink =
    "text-meevent-ink inline-flex min-h-9 items-center gap-1 text-xs font-medium hover:underline focus-visible:outline-meevent-ink focus-visible:outline-2 sm:text-sm";

type EventPage = Awaited<ReturnType<typeof eventApi.list>>;
type Sales = Awaited<ReturnType<typeof resultsApi.sales>>;
type Attendance = Awaited<ReturnType<typeof resultsApi.monthly>>;
type Agenda = Awaited<ReturnType<typeof readDashboardAgenda>>;
type Payout = Awaited<ReturnType<typeof resultsApi.payout>>;
type Priority = { event: EventResponseDto; phase: "checkIn" | "upcoming" | "finished" | "draft" };

function OverviewPanel({
    title,
    icon: Icon,
    link,
    className,
    children,
}: {
    title: string;
    icon: LucideIcon;
    link?: { href: string; label: string };
    className?: string;
    children: ReactNode;
}) {
    return (
        <Card className={cn(panelClass, className)}>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-neutral-100 px-4 py-3 sm:px-5">
                <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight sm:text-lg">
                    <span className={iconClass}>
                        <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    {title}
                </h2>
                {link && (
                    <Link href={link.href} className={textLink}>
                        {link.label}
                        <ChevronRight className="size-4" aria-hidden="true" />
                    </Link>
                )}
            </div>
            {children}
        </Card>
    );
}

function PanelMessage({ children }: { children: ReactNode }) {
    return <p className="px-4 py-5 text-sm text-neutral-600 sm:px-5">{children}</p>;
}

function PanelPlaceholder({ label }: { label: string }) {
    return (
        <Card aria-busy="true" className={cn(panelClass, "space-y-4 p-4 sm:p-5")}>
            <p role="status" className="sr-only">
                {label}
            </p>
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-24 w-full" />
        </Card>
    );
}

function DashboardAgenda({ agenda, today }: { agenda: Agenda | null; today: string }) {
    const events = agenda;
    return (
        <OverviewPanel
            title="Próximos eventos"
            icon={CalendarRange}
            link={{ href: publishedHref, label: "Ver más eventos" }}
            className={activityPanelClass}
        >
            {events === null ? (
                <PanelMessage>No pudimos cargar la agenda.</PanelMessage>
            ) : events.length === 0 ? (
                <PanelMessage>Tus próximos eventos publicados aparecerán aquí.</PanelMessage>
            ) : (
                <ul className={activityListClass}>
                    {events.map((event, index) => {
                        const start = new Date(event.startsAt);
                        const isToday = dateKey.format(start) === today;
                        const href = `${eventsHref}/${event.id}`;
                        return (
                            <li
                                key={event.id}
                                className={cn(
                                    "flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5",
                                    index === 0 && "bg-rose-50/45"
                                )}
                            >
                                <time
                                    dateTime={event.startsAt}
                                    className="text-meevent-ink grid w-12 shrink-0 place-items-center rounded-md border border-rose-100 bg-white py-1"
                                >
                                    <span
                                        className="text-lg leading-tight font-semibold"
                                        aria-hidden="true"
                                    >
                                        {eventDay.format(start)}
                                    </span>
                                    <span
                                        className="text-xs font-medium capitalize"
                                        aria-hidden="true"
                                    >
                                        {eventMonth.format(start)}
                                    </span>
                                    <span className="sr-only">{eventDate.format(start)}</span>
                                </time>
                                <div className="min-w-0 flex-1 basis-44">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <h3 className="min-w-0 text-sm font-semibold wrap-anywhere sm:text-base">
                                            <Link
                                                href={href}
                                                className="hover:text-meevent-ink hover:underline"
                                            >
                                                {event.title}
                                            </Link>
                                        </h3>
                                        {isToday && (
                                            <Badge
                                                variant="outline"
                                                className="text-meevent-ink border-rose-100 bg-rose-50"
                                            >
                                                Hoy
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 sm:text-sm">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Clock3
                                                className="size-3.5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {eventTime.format(start)}
                                        </span>
                                        {(event.venueName || event.address) && (
                                            <span className="inline-flex min-w-0 items-start gap-1.5">
                                                <MapPin
                                                    className="mt-0.5 size-3.5 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span className="wrap-anywhere">
                                                    {event.venueName || event.address}
                                                </span>
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <div className="ml-auto flex items-center gap-1">
                                    <Link
                                        href={`${href}/pedidos`}
                                        aria-label={`Pedidos de ${event.title}`}
                                        className={cn(
                                            buttonVariants({ variant: "ghost", size: "sm" }),
                                            "text-meevent-ink"
                                        )}
                                    >
                                        <Ticket className="size-3.5" aria-hidden="true" />
                                        Pedidos
                                    </Link>
                                    <Link
                                        href={href}
                                        aria-label={`Administrar ${event.title}`}
                                        className={cn(
                                            buttonVariants({ variant: "ghost", size: "sm" }),
                                            "text-meevent-ink size-9 p-0"
                                        )}
                                    >
                                        <ChevronRight className="size-4" aria-hidden="true" />
                                    </Link>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </OverviewPanel>
    );
}

function draftAction(event: EventResponseDto) {
    if (["REJECTED", "REVOKED"].includes(event.reviewStatus))
        return {
            label: "Revisar observaciones",
            icon: CircleAlert,
            priority: 0,
        };
    if (["PENDING", "IN_REVIEW"].includes(event.reviewStatus))
        return {
            label: event.reviewStatus === "PENDING" ? "Revisión pendiente" : "En revisión",
            icon: Clock3,
            priority: 2,
        };
    return {
        label: event.editable ? "Continuar borrador" : "Revisar estado",
        icon: FilePenLine,
        priority: 1,
    };
}

async function DashboardNextSteps({
    drafts,
    pausedEvents = [],
    bankAccountRequired = false,
    focusedDraftId,
}: {
    drafts: Promise<EventPage | null>;
    pausedEvents?: EventResponseDto[];
    bankAccountRequired?: boolean;
    focusedDraftId?: number;
}) {
    const data = await drafts;
    const items =
        data?.content
            .filter((event) => event.id !== focusedDraftId)
            .map((event) => ({ event, ...draftAction(event) }))
            .sort((left, right) => left.priority - right.priority)
            .slice(0, 3) ?? [];
    const taskRows = [
        ...pausedEvents.map((event) => ({
            title: event.title,
            label: "Revisar ventas pausadas",
            href: `${eventsHref}/${event.id}`,
            icon: CircleAlert,
        })),
        ...(bankAccountRequired
            ? [
                  {
                      title: "Configura tu cuenta bancaria",
                      label: "Hay un abono que requiere tus datos bancarios",
                      href: "/organizador/resultados?cuenta=1",
                      icon: Banknote,
                  },
              ]
            : []),
        ...items.map(({ event, label, icon }) => ({
            title: event.title,
            label,
            href: `${eventsHref}/${event.id}`,
            icon,
        })),
    ];
    return (
        <OverviewPanel
            title="Por atender"
            icon={ClipboardList}
            link={data?.totalElements ? { href: draftsHref, label: "Ver borradores" } : undefined}
            className={activityPanelClass}
        >
            {taskRows.length ? (
                <ul className={activityListClass}>
                    {taskRows.map(({ title, label, href, icon: Icon }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                className="group focus-visible:outline-meevent-ink flex items-center gap-3 px-4 py-3.5 hover:bg-rose-50/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] sm:px-5"
                            >
                                <span className="text-meevent-ink grid size-8 shrink-0 place-items-center rounded-md bg-rose-50">
                                    <Icon className="size-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="group-hover:text-meevent-ink text-sm font-semibold wrap-anywhere">
                                        {title}
                                    </p>
                                    <p className="mt-0.5 text-xs text-neutral-600">{label}</p>
                                </div>
                                <ChevronRight
                                    className="size-4 shrink-0 text-neutral-500"
                                    aria-hidden="true"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <Empty className="min-h-0 px-4 py-3 md:p-4">
                    <EmptyHeader className="gap-1.5">
                        <EmptyMedia variant="icon" className="text-meevent-ink mb-0 bg-rose-50">
                            {data ? (
                                <ClipboardCheck className="size-5" aria-hidden="true" />
                            ) : (
                                <CircleAlert className="size-5" aria-hidden="true" />
                            )}
                        </EmptyMedia>
                        <EmptyTitle className="text-sm">
                            {data
                                ? "No tienes pendientes por ahora"
                                : "No pudimos cargar los pendientes"}
                        </EmptyTitle>
                    </EmptyHeader>
                </Empty>
            )}
        </OverviewPanel>
    );
}

function recentPublishedEvents(data: EventPage | null) {
    return data?.content.filter(({ firstPublishedAt }) => firstPublishedAt).slice(0, 3) ?? [];
}

function RecentEventRow({
    event,
    sales,
    payout,
}: {
    event: EventResponseDto;
    sales: Sales;
    payout: Payout | null;
}) {
    const href = `${eventsHref}/${event.id}`;
    const stage =
        event.status === "CANCELLED"
            ? "CANCELLED"
            : event.status === "DRAFT"
              ? "WITHDRAWN"
              : event.status === "CLOSED"
                ? "FINISHED"
                : event.situation;
    const inProgress = stage === "IN_PROGRESS" || stage === "ONGOING";
    const stageTone =
        stage === "UPCOMING"
            ? "text-meevent-ink border-rose-100 bg-rose-50"
            : inProgress
              ? "border-emerald-100 bg-emerald-50 text-emerald-800"
              : "border-neutral-200 bg-neutral-100 text-neutral-700";
    const transferred = payout?.transferredCents;
    const netCents = transferred ?? payout?.estimatedWebNetCents;

    return (
        <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5">
            <div className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-md border border-rose-100 bg-rose-50">
                {event.bannerUrl ? (
                    <Image
                        src={event.bannerUrl}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                    />
                ) : (
                    <CalendarDays className="text-meevent-ink size-4" aria-hidden="true" />
                )}
            </div>
            <div className="min-w-0 flex-1 @3xl/overview:basis-32">
                <h3 className="text-sm font-semibold wrap-anywhere">
                    <Link href={href} className="hover:text-meevent-ink hover:underline">
                        {event.title}
                    </Link>
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                    <Badge variant="outline" className={stageTone}>
                        {workflowLabel(inProgress ? "ONGOING" : stage)}
                    </Badge>
                    {event.startsAt && (
                        <time dateTime={event.startsAt}>
                            {eventDate.format(new Date(event.startsAt))}
                        </time>
                    )}
                </div>
            </div>
            <div className="flex w-full justify-between gap-x-2.5 gap-y-2 border-t border-neutral-100 pt-2 @3xl/overview:w-auto @3xl/overview:border-0 @3xl/overview:pt-0">
                <dl className="flex flex-wrap items-start gap-x-4 gap-y-2 text-xs @3xl/overview:grid @3xl/overview:w-72 @3xl/overview:grid-cols-3 @3xl/overview:gap-x-2 @5xl/overview:w-96">
                    <div>
                        <dt className="text-neutral-600">Total bruto</dt>
                        <dd className="font-semibold tabular-nums">
                            {money.format(
                                (sales.web.grossTicketSalesCents + sales.door.amountCents) / 100
                            )}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-neutral-600">
                            {transferred != null ? "Monto transferido" : "Neto web estimado"}
                        </dt>
                        <dd className="font-semibold tabular-nums">
                            {netCents === undefined ? "Sin datos" : money.format(netCents / 100)}
                        </dd>
                    </div>
                    {payout && payout.pendingRefundsCents > 0 && (
                        <div>
                            <dt className="text-neutral-600">Devoluciones pendientes</dt>
                            <dd className="font-semibold tabular-nums">
                                {money.format(payout.pendingRefundsCents / 100)}
                            </dd>
                        </div>
                    )}
                </dl>
                <Link
                    href={`${href}/resultados#abono-web`}
                    aria-label={`Ver abono de ${event.title}`}
                    className={cn(
                        buttonVariants({ variant: "ghost", size: "sm" }),
                        "text-meevent-ink self-center"
                    )}
                >
                    Ver abono <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
            </div>
        </li>
    );
}

async function DashboardRecentSales({
    recent,
    token,
}: {
    recent: Promise<EventPage | null>;
    token: string;
}) {
    const data = await recent;
    const events = recentPublishedEvents(data);
    const reports = await Promise.all(
        events.map(async (event) => {
            const [sales, payout] = await Promise.all([
                readOverviewSales(token, event.id).catch(() => null),
                readOverviewPayout(token, event.id),
            ]);
            return { event, sales, payout };
        })
    );
    const available = reports.flatMap(({ event, sales, payout }) =>
        sales ? [{ event, sales, payout }] : []
    );
    const webCents = available.reduce((sum, { sales }) => sum + sales.web.grossTicketSalesCents, 0);
    const externalCents = available.reduce((sum, { sales }) => sum + sales.door.amountCents, 0);
    const partial = available.length !== reports.length;

    return (
        <OverviewPanel
            title="Ventas de eventos recientes"
            icon={ChartNoAxesColumn}
            link={{ href: "/organizador/resultados", label: "Ver resultados generales" }}
        >
            {available.length ? (
                <>
                    <div className="border-b border-rose-100 bg-rose-50/50 px-4 py-4 sm:px-5">
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 @xl/overview:grid-cols-[2fr_1fr_1fr]">
                            <div className="col-span-2 @xl/overview:col-span-1">
                                <dt className="text-sm font-medium">
                                    Total bruto de los eventos listados
                                </dt>
                                <dd className="text-meevent-ink text-3xl font-semibold tracking-tight tabular-nums">
                                    {money.format((webCents + externalCents) / 100)}
                                </dd>
                            </div>
                            <div className="self-end">
                                <dt className="text-sm text-neutral-600">Ventas web brutas</dt>
                                <dd className="text-lg font-semibold tabular-nums">
                                    {money.format(webCents / 100)}
                                </dd>
                            </div>
                            <div className="self-end">
                                <dt className="text-sm text-neutral-600">Cobros externos</dt>
                                <dd className="text-lg font-semibold tabular-nums">
                                    {money.format(externalCents / 100)}
                                </dd>
                            </div>
                        </dl>
                        {partial && (
                            <p className="mt-2 text-xs text-neutral-600">
                                Algunos eventos recientes no pudieron consultarse.
                            </p>
                        )}
                    </div>
                    <ul className="divide-y divide-neutral-100">
                        {available.map(({ event, sales, payout }) => (
                            <RecentEventRow
                                key={event.id}
                                event={event}
                                sales={sales}
                                payout={payout}
                            />
                        ))}
                    </ul>
                </>
            ) : (
                <PanelMessage>
                    {data && !events.length
                        ? "Las ventas aparecerán cuando publiques un evento."
                        : "No pudimos cargar las ventas de tus eventos recientes."}
                </PanelMessage>
            )}
        </OverviewPanel>
    );
}

async function needsPayoutAccount(
    recent: Promise<EventPage | null>,
    attendance: Promise<Attendance | null>,
    token: string
): Promise<boolean> {
    const [events, report] = await Promise.all([recent, attendance]);
    const ids = new Set(recentPublishedEvents(events).map(({ id }) => id));
    const lastClosed = report?.events.at(-1);
    if (lastClosed) ids.add(lastClosed.eventId);
    const payouts = await Promise.all(Array.from(ids, (id) => readOverviewPayout(token, id)));
    return payouts.some((payout) => payout?.status === "BANK_ACCOUNT_REQUIRED");
}

async function selectDashboardPriority({
    token,
    agenda,
    checkIn,
    attendance,
    recent,
    drafts,
}: {
    token: string;
    agenda: Promise<Agenda | null>;
    checkIn: Promise<EventResponseDto | null>;
    attendance: Promise<Attendance | null>;
    recent: Promise<EventPage | null>;
    drafts: Promise<EventPage | null>;
}): Promise<Priority | null> {
    const active = await checkIn;
    if (active) return { event: active, phase: "checkIn" };
    const next = (await agenda)?.[0];
    if (next) return { event: next, phase: "upcoming" };

    const [report, latest, draftsPage] = await Promise.all([attendance, recent, drafts]);
    const closed = report?.events.at(-1);
    if (closed) {
        const event =
            latest?.content.find(({ id }) => id === closed.eventId) ??
            (await eventApi.getById(closed.eventId, token).catch(() => null));
        if (event) return { event, phase: "finished" };
    }
    const finished = latest?.content
        .filter(
            (event) =>
                (event.status === "PUBLISHED" || event.status === "CLOSED") &&
                event.situation === "FINISHED"
        )
        .sort((a, b) => Date.parse(b.endsAt ?? "") - Date.parse(a.endsAt ?? ""))[0];
    if (finished) return { event: finished, phase: "finished" };
    const draft = draftsPage?.content
        .slice()
        .sort((a, b) => draftAction(a).priority - draftAction(b).priority)[0];
    return draft ? { event: draft, phase: "draft" } : null;
}

async function PriorityHero({
    priority,
    token,
    today,
}: {
    priority: Promise<Priority | null>;
    token: string;
    today: string;
}) {
    const focus = await priority;
    if (!focus) return null;
    const { event, phase } = focus;
    const [sales, attendance, payout] = await Promise.all([
        phase === "upcoming" || phase === "finished"
            ? readOverviewSales(token, event.id).catch(() => null)
            : null,
        phase === "checkIn" || phase === "finished"
            ? resultsApi.attendance(token, event.id).catch(() => null)
            : null,
        phase === "finished" ? readOverviewPayout(token, event.id) : null,
    ]);
    return (
        <DashboardPriorityEvent
            event={event}
            phase={phase}
            today={event.startsAt ? dateKey.format(new Date(event.startsAt)) === today : false}
            draftAction={phase === "draft" ? draftAction(event).label : undefined}
            sales={sales}
            attendance={attendance}
            payout={payout}
        />
    );
}

async function PriorityActivity({
    priority,
    agenda,
    drafts,
    today,
    bankAccountRequired,
}: {
    priority: Promise<Priority | null>;
    agenda: Promise<Agenda | null>;
    drafts: Promise<EventPage | null>;
    today: string;
    bankAccountRequired: Promise<boolean>;
}) {
    const [focus, events, accountRequired] = await Promise.all([
        priority,
        agenda,
        bankAccountRequired,
    ]);
    const pausedEvents = [
        ...(focus?.phase === "checkIn" &&
        focus.event.salesPaused &&
        !events?.some(({ id }) => id === focus.event.id)
            ? [focus.event]
            : []),
        ...(events?.filter(({ salesPaused }) => salesPaused) ?? []),
    ];

    return (
        <div className="grid gap-4 @4xl/overview:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <DashboardAgenda agenda={events} today={today} />
            <DashboardNextSteps
                drafts={drafts}
                pausedEvents={pausedEvents}
                bankAccountRequired={accountRequired}
                focusedDraftId={focus?.phase === "draft" ? focus.event.id : undefined}
            />
        </div>
    );
}

export default async function OrganizerDashboardPage() {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/organizador/resumen");
    if (session.role === "ATTENDEE") redirect("/organizador/activacion");
    if (session.role !== "ORGANIZER") redirect("/");

    const token = session.accessToken;
    const now = new Date();
    const today = dateKey.format(now);
    const [year, month] = today.split("-").map(Number);
    const from = new Date(Date.UTC(year, month - 6, 1)).toISOString().slice(0, 7);
    const to = today.slice(0, 7);
    const recent = eventApi.list(token, 0, 6, undefined, "id,desc").catch(() => null);
    const data = await recent;

    return (
        <div className="@container/overview min-w-0 space-y-5 sm:space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex min-w-0 items-center gap-3">
                    <span className={cn(iconClass, "size-10 bg-rose-100/75 sm:size-11")}>
                        <LayoutDashboard className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                            Resumen
                        </h1>
                        <time
                            dateTime={today}
                            className="mt-0.5 block text-xs text-neutral-600 first-letter:uppercase sm:text-sm"
                        >
                            {dateHeading.format(now)}
                        </time>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href="/organizador/escanear"
                        className={cn(
                            buttonVariants({ variant: "outline" }),
                            "text-meevent-ink border-rose-200 px-3 hover:bg-rose-50 sm:px-4"
                        )}
                    >
                        <ScanLine className="size-4" aria-hidden="true" /> Escanear QR
                    </Link>
                    <Link
                        href={createHref}
                        className={cn(
                            buttonVariants(),
                            "bg-meevent-ink hover:bg-meevent-ink/90 px-3 sm:px-4"
                        )}
                    >
                        <Plus className="size-4" aria-hidden="true" /> Crear evento
                    </Link>
                </div>
            </header>
            {data?.totalElements === 0 ? (
                <DashboardEmpty />
            ) : (
                <DashboardSections
                    recent={recent}
                    token={token}
                    now={now.getTime()}
                    today={today}
                    to={to}
                    from={from}
                />
            )}
        </div>
    );
}

function DashboardEmpty() {
    return (
        <Empty className="border border-neutral-200 bg-white">
            <EmptyHeader>
                <EmptyMedia variant="icon" className="text-meevent-ink size-12 bg-rose-50">
                    <CalendarPlus className="size-6" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>Aún no tienes eventos</EmptyTitle>
                <EmptyDescription>
                    Crea tu primer borrador para preparar el evento y solicitar su publicación.
                </EmptyDescription>
            </EmptyHeader>
            <Link
                href={createHref}
                className={cn(buttonVariants(), "bg-meevent-ink hover:bg-meevent-ink/90")}
            >
                Crear mi primer evento <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
        </Empty>
    );
}

function DashboardSections({
    recent,
    token,
    now,
    today,
    from,
    to,
}: {
    recent: Promise<EventPage | null>;
    token: string;
    now: number;
    today: string;
    from: string;
    to: string;
}) {
    const drafts = eventApi.list(token, 0, 6, "DRAFT", "id,desc").catch(() => null);
    const attendance = resultsApi.monthly(token, from, to).catch(() => null);
    const agenda = readDashboardAgenda(token, now).catch(() => null);
    const bankAccountRequired = needsPayoutAccount(recent, attendance, token);
    const priority = selectDashboardPriority({
        token,
        agenda,
        checkIn: readDashboardCheckIn(token, now).catch(() => null),
        attendance,
        recent,
        drafts,
    });

    return (
        <>
            <Suspense fallback={<PanelPlaceholder label="Cargando evento prioritario…" />}>
                <PriorityHero priority={priority} token={token} today={today} />
            </Suspense>
            <Suspense fallback={<PanelPlaceholder label="Cargando agenda y pendientes…" />}>
                <PriorityActivity
                    priority={priority}
                    agenda={agenda}
                    drafts={drafts}
                    today={today}
                    bankAccountRequired={bankAccountRequired}
                />
            </Suspense>
            <Suspense fallback={<PanelPlaceholder label="Cargando ventas…" />}>
                <DashboardRecentSales recent={recent} token={token} />
            </Suspense>
        </>
    );
}
