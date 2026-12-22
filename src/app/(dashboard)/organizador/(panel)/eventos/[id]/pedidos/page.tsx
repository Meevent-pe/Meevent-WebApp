import { Download, Globe, Receipt, Ticket, UserRound } from "lucide-react";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadLink } from "@/features/admissions/components/download-link";
import {
    eventSection,
    OrganizerEventHeading,
} from "@/features/organizer/components/organizer-event-heading";
import { ExternalSaleRegistration } from "@/features/admissions/components/external-sale-form";
import {
    JourneyStatus,
    Pagination,
    JourneyEmpty,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { displayDate, numberId, pageNumber, soles } from "@/features/admissions/lib/view";
import { buttonVariants } from "@/shared/components/ui/button";
import {
    EventRecordCell,
    eventRecordRow,
    EventRecordsTable,
} from "@/features/organizer/components/event-records";
import { EventRecordsFilters } from "@/features/organizer/components/event-records-filters";
import { OrderDetailSheet } from "@/features/organizer/components/order-detail-sheet";
import { QuickDoorSales } from "@/features/organizer/components/quick-door-sales";
import { OrganizerScrollNav } from "@/features/organizer/components/organizer-scroll-nav";
import { readEventForOrganizerView } from "@/features/organizer/server/event-view.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

export const metadata = { ...privatePage, title: "Pedidos del evento | Meevent" };
const webStates: Record<string, string> = {
    PENDING: "Pendiente de pago",
    PENDING_VERIFICATION: "Pendiente de correo",
    PAID: "Confirmada",
    FAILED: "Fallida",
    EXPIRED: "Vencida",
    REFUNDED: "Devuelta",
    PAID_OVERSOLD: "Pagada sin cupo",
};
const primaryOrderStates: Record<string, string> = {
    PAID: webStates.PAID,
    REFUNDED: webStates.REFUNDED,
};
const views = [
    { value: "", label: "Todos los pedidos", icon: Ticket },
    { value: "web", label: "Pedidos web", icon: Globe },
    { value: "asistidas", label: "Ventas asistidas", icon: UserRound },
    { value: "puerta", label: "Ventas rápidas en puerta", icon: Receipt },
];
const compactViewButton =
    "h-8 shrink-0 gap-1.5 px-2.5 text-xs focus-visible:ring-inset focus-visible:ring-offset-0";

export default async function OrdersPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{
        page?: string;
        search?: string;
        status?: string;
        vista?: string;
        pedido?: string;
        venta?: string;
    }>;
}) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const path = `/organizador/eventos/${id}/pedidos`;
    const filters = await searchParams;
    const view =
        views.find(({ value }) => value === filters.vista)?.value ??
        (filters.status === "ASSISTED" ? "asistidas" : "");
    const doorView = view === "puerta";
    const assistedView = view === "asistidas";
    const search = typeof filters.search === "string" ? filters.search.trim().slice(0, 150) : "";
    const status =
        !assistedView && filters.status && Object.hasOwn(webStates, filters.status)
            ? filters.status
            : "";
    const stateOptions = assistedView
        ? {}
        : status && !Object.hasOwn(primaryOrderStates, status)
          ? { ...primaryOrderStates, [status]: webStates[status] }
          : primaryOrderStates;
    const channel = assistedView ? "ASSISTED" : view === "web" ? "WEB" : null;
    const viewParams: Record<string, string> = view ? { vista: view } : {};
    const selection = new URLSearchParams();
    if (channel) selection.set("channel", channel);
    if (search) selection.set("search", search);
    if (status) selection.set("status", status);
    const query = new URLSearchParams({ page: String(pageNumber(filters.page)), size: "10" });
    selection.forEach((value, key) => query.set(key, value));
    const { accessToken } = await requireJourneySession(path);
    const [list, event] = await Promise.all([
        doorView ? null : loadJourney(path, () => admissionsApi.orders(accessToken, id, query)),
        doorView ? null : readEventForOrganizerView(id, accessToken).catch(() => null),
    ]);
    const eventDate = event?.startsAt
        ? displayDate(event.startsAt, event.timezone ?? "America/Lima")
        : undefined;
    const eventLocation = [
        ...new Set([event?.venueName?.trim(), event?.address?.trim()].filter(Boolean)),
    ].join(" · ");
    return (
        <div className="space-y-7">
            <OrganizerEventHeading
                appearance="plain"
                icon={<Ticket className="size-5" aria-hidden="true" />}
                title="Pedidos del evento"
                description={
                    doorView
                        ? "Consulta los cobros e ingresos que registraste por grupo en puerta."
                        : status === "REFUNDED"
                          ? "Pedidos devueltos por completo. La fecha corresponde a la compra."
                          : "Cada fila es un pedido. Una compra puede incluir varias entradas."
                }
                action={
                    <Suspense
                        fallback={
                            <Skeleton
                                className="h-10 w-42"
                                aria-label="Cargando opciones de venta"
                            />
                        }
                    >
                        <RegisterOrderSale eventId={id} token={accessToken} />
                    </Suspense>
                }
            />
            <OrganizerScrollNav label="Vistas de pedidos" activeKey={view} className="py-1">
                {views.map(({ value, label, icon: Icon }) => (
                    <Link
                        key={value}
                        className={cn(
                            buttonVariants({
                                variant: view === value ? "outline" : "ghost",
                                size: "sm",
                            }),
                            compactViewButton
                        )}
                        aria-current={view === value ? "page" : undefined}
                        href={value ? `${path}?vista=${value}` : path}
                        prefetch={value === "puerta" ? false : undefined}
                    >
                        <Icon className="size-3.5" aria-hidden="true" /> {label}
                    </Link>
                ))}
                {list && (
                    <DownloadLink
                        className={cn(
                            buttonVariants({ variant: "ghost", size: "sm" }),
                            compactViewButton
                        )}
                        href={`/api/organizer/downloads/events/${id}/orders${selection.size ? `?${selection}` : ""}`}
                    >
                        <Download className="size-3.5" aria-hidden="true" /> Descargar CSV
                    </DownloadLink>
                )}
            </OrganizerScrollNav>
            {list ? (
                <section
                    id="lista-de-pedidos"
                    className={eventSection + " @container scroll-mt-20"}
                >
                    <EventRecordsFilters
                        key={`${view}:${search === filters.pedido ? search : ""}`}
                        path={path}
                        search={search}
                        status={status}
                        options={stateOptions}
                        fixedParams={viewParams}
                        label="Buscar por nombre, correo o referencia"
                    />
                    {list.content.length ? (
                        <EventRecordsTable
                            label="Pedidos del evento"
                            columns={[
                                { label: "Comprador", className: "w-[30%] text-left" },
                                { label: "Fecha", className: "w-[16%] text-center" },
                                { label: "Total", className: "w-[17%] text-center" },
                                { label: "Estado", className: "w-[20%] text-center" },
                                { label: "Acciones", className: "w-[17%] text-center" },
                            ]}
                            className="@3xl:table-fixed"
                        >
                            {list.content.map((order) => {
                                const orderStatus =
                                    order.status === "ASSISTED"
                                        ? "Venta asistida"
                                        : (webStates[order.status] ?? order.status);
                                return (
                                    <tr
                                        role="row"
                                        key={order.orderNumber}
                                        className={eventRecordRow}
                                    >
                                        <EventRecordCell primary>
                                            <p className="font-medium text-neutral-950">
                                                {order.buyerFullName ||
                                                    order.buyerEmail ||
                                                    "Sin datos del comprador"}
                                            </p>
                                            {order.buyerFullName && order.buyerEmail && (
                                                <p className="text-xs text-neutral-600">
                                                    {order.buyerEmail}
                                                </p>
                                            )}
                                        </EventRecordCell>
                                        <EventRecordCell label="Fecha" align="center">
                                            <time
                                                dateTime={order.createdAt}
                                                title={displayDate(order.createdAt)}
                                                className="text-neutral-600 tabular-nums"
                                            >
                                                {displayDate(
                                                    order.createdAt,
                                                    "America/Lima",
                                                    "compact"
                                                )}
                                            </time>
                                        </EventRecordCell>
                                        <EventRecordCell label="Total" align="center">
                                            <span className="font-semibold whitespace-nowrap tabular-nums">
                                                {soles(order.totalCents)}
                                            </span>
                                        </EventRecordCell>
                                        <EventRecordCell label="Estado" align="center">
                                            <JourneyStatus
                                                tone={
                                                    order.status === "PAID"
                                                        ? "success"
                                                        : order.status === "ASSISTED"
                                                          ? "brand"
                                                          : "neutral"
                                                }
                                            >
                                                {orderStatus}
                                            </JourneyStatus>
                                            {order.refunds?.some(
                                                (refund) => refund.status === "PENDING"
                                            ) && (
                                                <p className="mt-1 text-xs font-medium text-amber-800">
                                                    Devolución pendiente
                                                </p>
                                            )}
                                            {order.status !== "REFUNDED" &&
                                                order.refunds?.some(
                                                    (refund) => refund.status === "CONFIRMED"
                                                ) && (
                                                    <p className="mt-1 text-xs font-medium text-emerald-700">
                                                        Devolución parcial confirmada
                                                    </p>
                                                )}
                                        </EventRecordCell>
                                        <EventRecordCell action align="center">
                                            <OrderDetailSheet
                                                key={
                                                    filters.pedido === order.orderNumber
                                                        ? `open-${order.orderNumber}`
                                                        : order.orderNumber
                                                }
                                                eventId={id}
                                                eventTitle={event?.title ?? `Evento #${id}`}
                                                eventDate={eventDate}
                                                eventLocation={eventLocation}
                                                order={order}
                                                status={orderStatus}
                                                initiallyOpen={filters.pedido === order.orderNumber}
                                                saleId={
                                                    filters.pedido === order.orderNumber
                                                        ? (numberId(filters.venta) ?? undefined)
                                                        : undefined
                                                }
                                            />
                                        </EventRecordCell>
                                    </tr>
                                );
                            })}
                        </EventRecordsTable>
                    ) : (
                        <JourneyEmpty
                            title={
                                status === "REFUNDED" && !search
                                    ? "Aún no hay pedidos devueltos por completo"
                                    : search || status
                                      ? "No se encontraron pedidos"
                                      : "Aún no hay pedidos"
                            }
                        />
                    )}
                    <Pagination
                        path={path}
                        section="lista-de-pedidos"
                        filters={{ ...viewParams, status, search }}
                        current={list.page.number}
                        total={list.page.totalPages}
                    />
                </section>
            ) : (
                <QuickDoorSales
                    eventId={id}
                    token={accessToken}
                    path={path}
                    page={pageNumber(filters.page)}
                />
            )}
        </div>
    );
}

async function RegisterOrderSale({ eventId, token }: { eventId: number; token: string }) {
    const event = await readEventForOrganizerView(eventId, token).catch(() => null);
    if (event?.status !== "PUBLISHED" || event.reviewStatus !== "APPROVED") return null;
    const [types, form] = await Promise.allSettled([
        workflowApi.tickets(token, eventId),
        workflowApi.form(token, eventId),
    ]);
    if (types.status === "rejected" || form.status === "rejected") return null;
    const active = types.value.filter(({ isActive }) => isActive);
    if (!active.some(({ quantityAvailable }) => quantityAvailable > 0)) return null;
    return (
        <ExternalSaleRegistration
            eventId={eventId}
            types={active}
            questions={form.value?.schemaJson ?? []}
        />
    );
}
