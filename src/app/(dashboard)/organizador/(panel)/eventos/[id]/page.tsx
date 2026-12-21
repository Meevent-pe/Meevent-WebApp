import Image from "next/image";
import { Suspense } from "react";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { ScreenSkeleton } from "@/shared/components/ui/screen-skeleton";
import {
    draftPublicationStage,
    EventPublicationFooter,
} from "@/features/organizer/components/event-publication-guide";
import { notFound, redirect } from "next/navigation";
import {
    CalendarDays,
    ClipboardList,
    Eye,
    ImageIcon,
    MapPin,
    Monitor,
    Ticket,
    UsersRound,
} from "lucide-react";
import { ConfigurationSection } from "@/features/organizer/components/event-configuration-section";
import { EventConfigurationAccordion } from "@/features/organizer/components/event-configuration-accordion";
import { EventConfigurationSave } from "@/features/organizer/components/event-configuration-save";
import { EventPreviewDevices } from "@/features/organizer/components/event-preview-devices";
import accordionStyles from "@/features/organizer/components/event-configuration-accordion.module.css";
import { getSession } from "@/features/auth/session.server";
import { EventEditForm } from "@/features/events/components/event-edit-form";
import { EventLifecycleActions } from "@/features/events/components/event-lifecycle-actions";
import { EventChanges } from "@/features/events/components/event-changes";
import { EventQuestions } from "@/features/events/components/event-configuration";
import { TicketConfiguration } from "@/features/events/components/ticket-configuration";
import {
    readEventForOrganizerView,
    readEventPublicationForOrganizerView,
    readEventVisibilityForOrganizerView,
} from "@/features/organizer/server/event-view.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { configurationEditable } from "@/features/events/schemas/workflow.schemas";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { BackendApiError } from "@/shared/services/backend-client.server";
import {
    allowedEventVisibility,
    EventVisibilityPanel,
} from "@/features/events/catalog/event-visibility-panel";
import { visibilityLabels } from "@/features/events/catalog/contracts";
import { cn } from "@/shared/lib/utils";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { EventDescription } from "@/features/events/components/event-description";

export const metadata = {
    title: "Administrar evento | Meevent",
    robots: { index: false, follow: false },
};

const eventDate = new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Lima",
});

function EventDetailsSummary({
    event,
    categoryName,
}: {
    event: EventResponseDto;
    categoryName?: string;
}) {
    return (
        <section className="min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3.5 sm:px-5">
                <h3 className="font-semibold">Información actual</h3>
                {event.firstPublishedAt && (
                    <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
                        Versión vigente
                    </span>
                )}
            </header>
            <div className="grid min-w-0 gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-7">
                <div className="min-w-0 space-y-4">
                    <h4 className="text-xl leading-tight font-semibold tracking-tight wrap-anywhere text-neutral-950 sm:text-2xl">
                        {event.title}
                    </h4>
                    {categoryName && (
                        <span className="text-meevent-ink inline-flex rounded-full bg-rose-50 px-3 py-1 text-xs font-medium">
                            {categoryName}
                        </span>
                    )}
                    <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
                        {[
                            {
                                label: "Inicio del evento",
                                value: event.startsAt,
                                Icon: CalendarDays,
                            },
                            { label: "Fin del evento", value: event.endsAt, Icon: CalendarDays },
                        ].map(({ label, value, Icon }) => (
                            <div
                                key={label}
                                className="relative min-w-0 rounded-md bg-neutral-50 p-3 pl-12"
                            >
                                <Icon
                                    className="text-meevent-ink absolute top-3.5 left-3 size-4"
                                    aria-hidden="true"
                                />
                                <dt className="text-xs font-medium text-neutral-600">
                                    {label} · Lima
                                </dt>
                                <dd className="mt-1 font-medium">
                                    {value ? (
                                        <time dateTime={value}>
                                            {eventDate.format(new Date(value))}
                                        </time>
                                    ) : (
                                        "Por completar"
                                    )}
                                </dd>
                            </div>
                        ))}
                        <div className="relative min-w-0 rounded-md bg-neutral-50 p-3 pl-12 sm:col-span-2">
                            <MapPin
                                className="text-meevent-ink absolute top-3.5 left-3 size-4"
                                aria-hidden="true"
                            />
                            <dt className="text-xs font-medium text-neutral-600">Ubicación</dt>
                            <dd className="mt-1 wrap-anywhere">
                                <span className="block font-medium">
                                    {event.venueName || event.address || "Por completar"}
                                </span>
                                {event.venueName && event.address && (
                                    <span className="block text-neutral-600">{event.address}</span>
                                )}
                            </dd>
                        </div>
                        <div className="relative min-w-0 rounded-md bg-neutral-50 p-3 pl-12 sm:col-span-2">
                            <UsersRound
                                className="text-meevent-ink absolute top-3.5 left-3 size-4"
                                aria-hidden="true"
                            />
                            <dt className="text-xs font-medium text-neutral-600">
                                Público del evento
                            </dt>
                            <dd className="mt-1 font-medium">
                                {event.adultsOnly ? "Solo para mayores de 18 años" : "Todo público"}
                            </dd>
                        </div>
                    </dl>
                </div>
                <dl
                    className={cn(
                        "grid min-w-0 items-start gap-3",
                        event.squareImageUrl && "sm:grid-cols-[2fr_1fr]"
                    )}
                >
                    <div>
                        <dt className="mb-2 text-xs font-medium text-neutral-600">Portada</dt>
                        <dd className="relative aspect-[2/1] overflow-hidden rounded-md bg-neutral-100">
                            {event.bannerUrl ? (
                                <Image
                                    src={event.bannerUrl}
                                    alt=""
                                    fill
                                    sizes="(min-width: 768px) 40vw, 100vw"
                                    className="object-contain"
                                />
                            ) : (
                                <span className="flex size-full items-center justify-center gap-2 text-neutral-600">
                                    <ImageIcon className="size-4" aria-hidden="true" />
                                    Sin portada
                                </span>
                            )}
                        </dd>
                    </div>
                    {event.squareImageUrl && (
                        <div className="min-w-0">
                            <dt className="mb-2 text-xs font-medium text-neutral-600">
                                Imagen cuadrada
                            </dt>
                            <dd className="relative aspect-square overflow-hidden rounded-md bg-neutral-100">
                                <Image
                                    src={event.squareImageUrl}
                                    alt=""
                                    fill
                                    sizes="(min-width: 768px) 20vw, 100vw"
                                    className="object-contain"
                                />
                            </dd>
                        </div>
                    )}
                </dl>
            </div>
            <section className="space-y-2 border-t border-neutral-100 px-4 py-4 sm:px-5">
                <h4 className="text-sm font-semibold text-neutral-800">Descripción</h4>
                <EventDescription description={event.description || "Sin descripción"} />
            </section>
        </section>
    );
}

export default async function OrganizerEventPage({ params }: { params: Promise<{ id: string }> }) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) notFound();
    const session = await getSession();
    if (!session) redirect(`/iniciar-sesion?next=/organizador/eventos/${id}`);
    let event;
    try {
        event = await readEventForOrganizerView(id, session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/organizador/eventos");
        if (error instanceof BackendApiError && error.status === 404) notFound();
        return (
            <FormAlert type="error" message="No se pudo consultar el evento o no tienes acceso." />
        );
    }
    return (
        <Suspense fallback={<ScreenSkeleton label="Cargando configuración…" kind="list" />}>
            <EventConfiguration event={event} token={session.accessToken} />
        </Suspense>
    );
}

async function EventConfiguration({ event, token }: { event: EventResponseDto; token: string }) {
    const { id } = event;
    const categoryFilters = catalogApi.filters().catch(() => null);
    const [publication, [form, changes, discovery]] = await Promise.all([
        readEventPublicationForOrganizerView(token, id),
        Promise.allSettled([
            workflowApi.form(token, id),
            event.firstPublishedAt ? workflowApi.changes(token, id) : Promise.resolve([]),
            readEventVisibilityForOrganizerView(token, id),
        ]),
    ]);
    const { tickets, readiness, now } = publication;
    const categories = (await categoryFilters)?.categories ?? [];
    const stage = draftPublicationStage(event);
    const editable = configurationEditable(event);
    const visibilityLocked =
        event.salesPaused ||
        (event.firstPublishedAt !== null &&
            (changes.status !== "fulfilled" ||
                changes.value.some((change) => change.status === "PENDING")));
    const canSaveVisibility =
        discovery.status === "fulfilled" &&
        allowedEventVisibility(event, discovery.value.visibility, visibilityLocked).length > 0;
    const formId = editable ? `event-details-${id}` : undefined;
    const canDelete =
        event.deletedAt === null &&
        event.situation !== "FINISHED" &&
        event.reviewStatus !== "IN_REVIEW" &&
        (event.status === "DRAFT" || event.status === "PUBLISHED");
    const ticketCount = tickets.status === "fulfilled" ? tickets.value.length : null;
    const questionCount = form.status === "fulfilled" ? (form.value?.schemaJson.length ?? 0) : null;
    return (
        <EventConfigurationSave
            key={`${id}-${visibilityLocked ? "locked" : "available"}`}
            eventId={id}
            serverVisibility={discovery.status === "fulfilled" ? discovery.value.visibility : null}
        >
            <div className={cn("space-y-6", accordionStyles.configuration)}>
                {event.cancellationReason && (
                    <p className="rounded-lg border bg-white p-4 text-sm">
                        Cancelación: {event.cancellationReason}
                    </p>
                )}
                {event.salesPaused && (
                    <FormAlert
                        type="error"
                        message="El evento tiene una actualización en proceso. Las ventas están pausadas; espera revisión y comunicación."
                    />
                )}
                {event.reviewStatus === "REJECTED" && event.reviewReason && (
                    <FormAlert type="error" message={event.reviewReason} />
                )}
                <EventConfigurationAccordion key={id}>
                    <ConfigurationSection
                        id="datos"
                        title="Datos del evento"
                        description="Descripción, portada, fecha y ubicación"
                        icon={<CalendarDays className="size-5" />}
                        complete={stage === "requirements" ? readiness.details : undefined}
                    >
                        {editable ? (
                            <EventEditForm
                                categories={categories}
                                key={`${event.id}-${event.contentVersion}`}
                                event={event}
                                formId={formId}
                            />
                        ) : (
                            <>
                                <EventDetailsSummary
                                    event={event}
                                    categoryName={
                                        categories.find(
                                            (category) => category.slug === event.categorySlug
                                        )?.name
                                    }
                                />
                                {event.firstPublishedAt &&
                                    (changes.status === "fulfilled" ? (
                                        <EventChanges
                                            categories={categories}
                                            event={event}
                                            changes={changes.value}
                                            now={now}
                                        />
                                    ) : (
                                        <FormAlert
                                            type="error"
                                            message="No se pudieron consultar las propuestas. Recarga para volver a intentar."
                                        />
                                    ))}
                            </>
                        )}
                    </ConfigurationSection>
                    <ConfigurationSection
                        id="entradas"
                        title="Entradas"
                        description="Tipos de entrada, precios y cupos"
                        icon={<Ticket className="size-5" />}
                        summary={
                            ticketCount === null
                                ? undefined
                                : ticketCount === 1
                                  ? "1 tipo de entrada"
                                  : `${ticketCount} tipos de entrada`
                        }
                    >
                        {tickets.status === "fulfilled" ? (
                            <TicketConfiguration event={event} tickets={tickets.value} />
                        ) : (
                            <FormAlert
                                type="error"
                                message="No se pudieron cargar los tipos de entrada. Recarga antes de modificar."
                            />
                        )}
                    </ConfigurationSection>
                    <ConfigurationSection
                        id="formulario"
                        title="Formulario"
                        description="Preguntas para quienes se inscriben"
                        icon={<ClipboardList className="size-5" />}
                        summary={
                            questionCount === null
                                ? undefined
                                : questionCount === 1
                                  ? "1 pregunta"
                                  : `${questionCount} preguntas`
                        }
                    >
                        {form.status === "fulfilled" ? (
                            <EventQuestions
                                key={`${event.contentVersion}-${form.value?.version ?? 0}`}
                                event={event}
                                questions={form.value?.schemaJson ?? []}
                            />
                        ) : (
                            <FormAlert
                                type="error"
                                message="No se pudo consultar el formulario. No se habilita su edición para evitar sobrescribirlo."
                            />
                        )}
                    </ConfigurationSection>
                    <ConfigurationSection
                        id="visibilidad"
                        title="Visibilidad"
                        description="Quién puede encontrar el evento y acceder a él"
                        icon={<Eye className="size-5" />}
                        summary={
                            discovery.status === "fulfilled"
                                ? visibilityLabels[discovery.value.visibility]
                                : undefined
                        }
                    >
                        {discovery.status === "fulfilled" ? (
                            <EventVisibilityPanel
                                event={event}
                                settings={discovery.value}
                                visibilityLocked={visibilityLocked}
                            />
                        ) : (
                            <FormAlert
                                type="error"
                                message="No se pudo consultar la visibilidad del evento."
                            />
                        )}
                    </ConfigurationSection>
                    {!event.deletedAt && (
                        <ConfigurationSection
                            id="vista-previa"
                            title="Vista previa"
                            description="Cómo se verá en computadora, tablet y móvil"
                            icon={<Monitor className="size-5" />}
                            keepMounted={false}
                        >
                            <EventPreviewDevices id={id} />
                        </ConfigurationSection>
                    )}
                </EventConfigurationAccordion>
                {event.firstPublishedAt && (
                    <EventLifecycleActions event={event} now={now} canDelete={canDelete} />
                )}
                <EventPublicationFooter
                    event={event}
                    readiness={readiness}
                    stage={stage}
                    formId={formId}
                    canDelete={!event.firstPublishedAt && canDelete}
                    canSaveVisibility={canSaveVisibility}
                />
            </div>
        </EventConfigurationSave>
    );
}
