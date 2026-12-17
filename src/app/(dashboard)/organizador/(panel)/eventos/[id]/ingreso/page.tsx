import { ArrowDown, ScanLine, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrganizerEventHeading } from "@/features/organizer/components/organizer-event-heading";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import {
    JourneyError,
    JourneyEmpty,
    JourneyStatus,
    Pagination,
    privatePage,
} from "@/features/admissions/components/journey-ui";

import { AssignStaff, RevokeStaff } from "@/features/admissions/components/door-operations";
import { ticketLabels, type TicketStatus } from "@/features/admissions/contracts";
import { displayDate, numberId, pageNumber } from "@/features/admissions/lib/view";
import { readEventForOrganizerView } from "@/features/organizer/server/event-view.server";

import { buttonVariants } from "@/shared/components/ui/button";
import { AdmissionRowActions } from "@/features/admissions/components/event-row-actions";
import {
    EventRecordCell,
    eventRecordRow,
    EventRecordsTable,
} from "@/features/organizer/components/event-records";
import { EventRecordsFilters } from "@/features/organizer/components/event-records-filters";

export const metadata = { ...privatePage, title: "Ingreso y lista de puerta | Meevent" };

export default async function DoorPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const path = `/organizador/eventos/${id}/ingreso`;
    const session = await requireJourneySession(path);
    const token = session.accessToken;
    const filters = await searchParams;
    const page = pageNumber(filters.page);
    const search = typeof filters.search === "string" ? filters.search.trim().slice(0, 150) : "";
    const status = ["VALID", "USED", "CANCELLED"].includes(filters.status ?? "")
        ? (filters.status as TicketStatus)
        : "";
    const query = new URLSearchParams({ page: String(page), size: "10" });
    if (search) query.set("search", search);
    if (status) query.set("status", status);

    const event = await loadJourney(path, () => readEventForOrganizerView(id, token));
    const [door, staff] = await Promise.allSettled([
        admissionsApi.door(token, id, query),
        admissionsApi.staff(token, id),
    ]);
    const matchingOrder =
        door.status === "fulfilled" &&
        search &&
        !status &&
        door.value.page.totalPages === 1 &&
        door.value.content.length > 0 &&
        door.value.content.every(
            ({ orderNumber }) => orderNumber.toLowerCase() === search.toLowerCase()
        )
            ? { reference: door.value.content[0].orderNumber, issued: door.value.content.length }
            : null;
    return (
        <div className="space-y-7">
            <OrganizerEventHeading
                appearance="plain"
                icon={<ScanLine className="size-5" aria-hidden="true" />}
                title="Ingreso al evento"
                description="Consulta quién ya ingresó y gestiona el acceso de tus ayudantes."
                action={
                    <a href="#ayudantes" className={buttonVariants({ variant: "outline" })}>
                        <ArrowDown className="size-4" aria-hidden="true" /> Ver ayudantes
                    </a>
                }
            />
            <section id="lista-de-puerta" className="@container scroll-mt-20 space-y-4">
                <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
                        Lista de puerta
                    </h3>
                    {matchingOrder && (
                        <p className="text-sm text-neutral-600">
                            {matchingOrder.issued}{" "}
                            {matchingOrder.issued === 1 ? "entrada emitida" : "entradas emitidas"} ·
                            Pedido {matchingOrder.reference}
                        </p>
                    )}
                </header>
                <EventRecordsFilters
                    path={path}
                    section="lista-de-puerta"
                    search={search}
                    status={status}
                    options={ticketLabels}
                    label="Buscar por nombre o número de orden"
                />
                {door.status === "rejected" ? (
                    <JourneyError />
                ) : (
                    <>
                        {door.value.content.length ? (
                            <EventRecordsTable
                                label="Lista de puerta"
                                columns={[
                                    "Asistente",
                                    "Tipo de entrada",
                                    "Pedido",
                                    "Estado",
                                    "Hora de ingreso",
                                    "Acciones",
                                ]}
                            >
                                {door.value.content.map((ticket) => (
                                    <tr role="row" key={ticket.id} className={eventRecordRow}>
                                        <EventRecordCell primary>
                                            <p className="font-semibold">
                                                {ticket.attendeeFullName}
                                            </p>
                                            <p className="text-xs text-neutral-600">
                                                Entrada #{ticket.id}
                                            </p>
                                        </EventRecordCell>
                                        <EventRecordCell label="Tipo de entrada">
                                            {ticket.ticketTypeName}
                                        </EventRecordCell>
                                        <EventRecordCell label="Pedido">
                                            <Link
                                                prefetch={false}
                                                href={`/organizador/eventos/${id}/pedidos?${new URLSearchParams({ search: ticket.orderNumber })}`}
                                                aria-label={`Ver pedido ${ticket.orderNumber}`}
                                                className="text-meevent-ink font-medium tabular-nums hover:underline"
                                            >
                                                {ticket.orderNumber}
                                            </Link>
                                        </EventRecordCell>
                                        <EventRecordCell label="Estado">
                                            <JourneyStatus
                                                tone={
                                                    ticket.status === "USED"
                                                        ? "success"
                                                        : ticket.status === "CANCELLED"
                                                          ? "danger"
                                                          : "neutral"
                                                }
                                            >
                                                {ticketLabels[ticket.status]}
                                            </JourneyStatus>
                                            {ticket.refundStatus && (
                                                <p className="mt-1 text-xs text-neutral-600">
                                                    Devolución{" "}
                                                    {ticket.refundStatus === "CONFIRMED"
                                                        ? "confirmada"
                                                        : "pendiente"}
                                                </p>
                                            )}
                                            {ticket.attended && ticket.status !== "USED" && (
                                                <p className="text-xs text-neutral-600">
                                                    Asistencia contabilizada
                                                </p>
                                            )}
                                        </EventRecordCell>
                                        <EventRecordCell label="Hora de ingreso">
                                            <p className="text-neutral-600">
                                                {ticket.usedAt
                                                    ? displayDate(
                                                          ticket.usedAt,
                                                          event.timezone ?? "America/Lima"
                                                      )
                                                    : "—"}
                                            </p>
                                            {ticket.usedAt && ticket.usedByUserId && (
                                                <p className="text-xs text-neutral-600">
                                                    Usuario #{ticket.usedByUserId}
                                                </p>
                                            )}
                                        </EventRecordCell>
                                        <EventRecordCell action>
                                            <AdmissionRowActions
                                                history={`${path}/${ticket.id}`}
                                                eventId={id}
                                                ticketId={ticket.id}
                                                attendee={ticket.attendeeFullName}
                                                action={
                                                    event.status === "PUBLISHED" &&
                                                    !ticket.refundStatus &&
                                                    ticket.status !== "CANCELLED"
                                                        ? ticket.status === "USED"
                                                            ? "REVERT"
                                                            : "ADMIT"
                                                        : undefined
                                                }
                                            />
                                        </EventRecordCell>
                                    </tr>
                                ))}
                            </EventRecordsTable>
                        ) : (
                            <JourneyEmpty
                                title={
                                    search || status
                                        ? "No se encontraron entradas"
                                        : "Aún no hay entradas en la lista de puerta"
                                }
                            />
                        )}
                        <Pagination
                            path={path}
                            section="lista-de-puerta"
                            filters={{ search, status }}
                            current={door.value.page.number}
                            total={door.value.page.totalPages}
                        />
                    </>
                )}
            </section>
            <section
                id="ayudantes"
                className="min-w-0 scroll-mt-20 overflow-hidden rounded-lg border border-neutral-200 bg-white"
            >
                <div className="space-y-4 p-4 sm:p-5">
                    <h3 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-neutral-900">
                        <Users className="text-meevent-ink size-5" aria-hidden="true" /> Ayudantes
                        asignados
                    </h3>
                    <AssignStaff eventId={id} />
                </div>
                <div className="border-t border-neutral-200 bg-neutral-50/60">
                    <h4 className="border-b border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-600 sm:px-5">
                        Personas con acceso
                    </h4>
                    {staff.status === "rejected" ? (
                        <div className="p-4">
                            <JourneyError />
                        </div>
                    ) : staff.value.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-neutral-600 sm:px-5">
                            Aún no hay ayudantes.
                        </p>
                    ) : (
                        <ul className="divide-y divide-neutral-200 bg-white">
                            {staff.value.map((member) => (
                                <li
                                    key={member.userId}
                                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 sm:px-5"
                                >
                                    <p className="min-w-0 text-sm wrap-anywhere">{member.email}</p>
                                    <RevokeStaff
                                        eventId={id}
                                        userId={member.userId}
                                        email={member.email}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>
        </div>
    );
}
