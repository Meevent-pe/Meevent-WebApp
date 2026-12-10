import { Mail, Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
    JourneyStatus,
    JourneyBack,
    JourneyEmpty,
    Pagination,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import {
    eventSection,
    OrganizerEventHeading,
} from "@/features/organizer/components/organizer-event-heading";
import { displayDate, numberId, pageNumber } from "@/features/admissions/lib/view";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { organizerDiscoveryApi } from "@/features/events/catalog/catalog-api.server";
import { InvitationActions, InviteForm } from "@/features/events/catalog/discovery-controls";
import {
    readEventForOrganizerView,
    readEventVisibilityForOrganizerView,
} from "@/features/organizer/server/event-view.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import {
    EventRecordCell,
    eventRecordRow,
    EventRecordsTable,
} from "@/features/organizer/components/event-records";

export const metadata = { ...privatePage, title: "Invitaciones | Meevent" };

const labels = {
    REQUESTED: "Envío solicitado",
    SENT: "Correo enviado",
    FAILED: "Problema en el envío",
};

export default async function InvitationsPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const base = `/organizador/eventos/${id}`;
    const path = `${base}/invitaciones`;
    const { accessToken } = await requireJourneySession(path);
    const filters = await searchParams;
    const page = Math.min(pageNumber(filters.page), 10_000);
    const search = typeof filters.search === "string" ? filters.search.trim().slice(0, 150) : "";
    const status = filters.status && Object.hasOwn(labels, filters.status) ? filters.status : "";
    const { event, invitations } = await loadJourney(path, async () => {
        const [event, settings] = await Promise.all([
            readEventForOrganizerView(id, accessToken),
            readEventVisibilityForOrganizerView(accessToken, id),
        ]);
        const invitations =
            event.firstPublishedAt &&
            event.status !== "DRAFT" &&
            settings.visibility === "INVITE_ONLY"
                ? await organizerDiscoveryApi.invitations(accessToken, id, page, { search, status })
                : null;
        return { event, invitations };
    }).catch((error: unknown) => {
        if (error instanceof BackendApiError && [403, 404].includes(error.status)) notFound();
        throw error;
    });
    if (!event.firstPublishedAt || event.status === "DRAFT") redirect(base);
    if (!invitations) notFound();
    const canInvite = event.status === "PUBLISHED" && event.situation === "UPCOMING";
    return (
        <div className="space-y-6">
            <JourneyBack href={`${base}#visibilidad`}>Volver a visibilidad</JourneyBack>
            <OrganizerEventHeading
                appearance="plain"
                icon={<Mail className="size-5" aria-hidden="true" />}
                title="Invitaciones"
            >
                <p>Gestiona quién puede abrir la ficha y reservar entradas.</p>
            </OrganizerEventHeading>
            {canInvite ? (
                <section className={eventSection}>
                    <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
                        Enviar invitación por correo
                    </h3>
                    <p className="text-sm text-neutral-600">
                        La invitación da acceso al correo verificado de la persona que la recibe.
                    </p>
                    <InviteForm eventId={id} />
                </section>
            ) : (
                <p className="text-sm text-neutral-600">
                    El envío de invitaciones está disponible antes del inicio del evento.
                </p>
            )}
            <section
                id="lista-de-invitaciones"
                className={eventSection + " @container scroll-mt-20"}
            >
                <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
                    Invitaciones activas
                </h3>
                {(search || status || invitations.page.totalElements > 0) && (
                    <Form
                        key={`${search}:${status}`}
                        action={path}
                        role="search"
                        aria-label="Filtrar invitaciones"
                        className="grid items-center gap-2 @xl:grid-cols-[minmax(0,1fr)_minmax(10rem,13rem)_auto]"
                    >
                        <div className="relative min-w-0">
                            <Search
                                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
                                aria-hidden="true"
                            />
                            <Input
                                name="search"
                                type="search"
                                defaultValue={search}
                                maxLength={150}
                                aria-label="Buscar por correo"
                                placeholder="Buscar por correo"
                                className="h-10 bg-white pl-9"
                            />
                        </div>
                        <Select name="status" defaultValue={status || "all"}>
                            <SelectTrigger
                                aria-label="Estado de envío"
                                className="border-input focus-visible:ring-ring/50 h-10 rounded-md border bg-white px-3 text-sm focus-visible:ring-2"
                            >
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todos los estados</SelectItem>
                                {Object.entries(labels).map(([value, label]) => (
                                    <SelectItem key={value} value={value}>
                                        {label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <div className="flex items-center gap-2">
                            <Button type="submit" variant="outline" className="h-10">
                                Buscar
                            </Button>
                            {(search || status) && (
                                <Link className={buttonVariants({ variant: "ghost" })} href={path}>
                                    Limpiar
                                </Link>
                            )}
                        </div>
                    </Form>
                )}
                {invitations.content.length ? (
                    <EventRecordsTable
                        label="Invitaciones activas"
                        columns={[
                            "Correo invitado",
                            { label: "Último intento de envío", className: "text-center" },
                            { label: "Estado", className: "text-center" },
                            { label: "Acciones", className: "text-right" },
                        ]}
                    >
                        {invitations.content.map((invitation) => (
                            <tr role="row" key={invitation.id} className={eventRecordRow}>
                                <EventRecordCell primary>
                                    <span className="font-medium">{invitation.email}</span>
                                </EventRecordCell>
                                <EventRecordCell label="Último intento de envío" align="center">
                                    <time
                                        dateTime={invitation.deliveryRequestedAt}
                                        className="text-neutral-600 tabular-nums"
                                    >
                                        {displayDate(
                                            invitation.deliveryRequestedAt,
                                            "America/Lima",
                                            "compact"
                                        )}
                                    </time>
                                </EventRecordCell>
                                <EventRecordCell label="Estado" align="center">
                                    <JourneyStatus
                                        tone={
                                            invitation.deliveryStatus === "FAILED"
                                                ? "danger"
                                                : invitation.deliveryStatus === "SENT"
                                                  ? "success"
                                                  : "neutral"
                                        }
                                    >
                                        {labels[invitation.deliveryStatus]}
                                    </JourneyStatus>
                                </EventRecordCell>
                                <EventRecordCell action>
                                    <InvitationActions
                                        eventId={id}
                                        email={invitation.email}
                                        invitationId={invitation.id}
                                        canResend={canInvite}
                                    />
                                </EventRecordCell>
                            </tr>
                        ))}
                    </EventRecordsTable>
                ) : (
                    <JourneyEmpty
                        title={
                            search || status
                                ? "No se encontraron invitaciones"
                                : "Aún no hay invitaciones"
                        }
                    >
                        {!search &&
                            !status &&
                            canInvite &&
                            "Envía la primera para darle acceso a la persona invitada."}
                    </JourneyEmpty>
                )}
                <Pagination
                    path={path}
                    section="lista-de-invitaciones"
                    filters={{ search, status }}
                    current={invitations.page.number}
                    total={invitations.page.totalPages}
                />
            </section>
        </div>
    );
}
