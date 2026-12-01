import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { EventEditForm } from "@/features/events/components/event-edit-form";
import { EventLifecycleActions } from "@/features/events/components/event-lifecycle-actions";
import { EventChanges } from "@/features/events/components/event-changes";
import {
    EventQuestions,
    TicketConfiguration,
} from "@/features/events/components/event-configuration";
import { eventApi } from "@/features/events/server/event-api.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { configurationEditable } from "@/features/events/schemas/workflow.schemas";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = {
    title: "Administrar evento | Meevent",
    robots: { index: false, follow: false },
};
export default async function OrganizerEventPage({ params }: { params: Promise<{ id: string }> }) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) notFound();
    const session = await getSession();
    if (!session) redirect(`/iniciar-sesion?next=/organizador/eventos/${id}`);
    let event;
    try {
        event = await eventApi.getById(id, session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/organizador/eventos");
        if (error instanceof BackendApiError && error.status === 404) notFound();
        return (
            <FormAlert type="error" message="No se pudo consultar el evento o no tienes acceso." />
        );
    }
    const [review, tickets, form, changes] = await Promise.allSettled([
        workflowApi.review(session.accessToken, id),
        workflowApi.tickets(session.accessToken, id),
        workflowApi.form(session.accessToken, id),
        workflowApi.changes(session.accessToken, id),
    ]);
    const editable = configurationEditable(event);
    const date = (value: string | null) =>
        value
            ? new Date(value).toLocaleString("es-PE", { timeZone: "America/Lima" })
            : "Por completar";
    return (
        <div className="space-y-6">
            <Link className="text-sm underline" href="/organizador/eventos">
                ← Volver a eventos
            </Link>
            <header className="space-y-2">
                <h1 className="text-2xl font-semibold">{event.title}</h1>
                <p className="text-sm">
                    {workflowLabel(event.status)} · Revisión: {workflowLabel(event.reviewStatus)} ·{" "}
                    {workflowLabel(event.situation)}
                </p>
                {event.firstPublishedAt && (
                    <Link
                        className="text-sm underline"
                        href={`/eventos/${encodeURIComponent(event.slug)}`}
                    >
                        Ver landing pública informativa
                    </Link>
                )}
            </header>
            {event.reviewReason && (
                <p className="rounded-lg border bg-white p-4 text-sm">
                    Motivo de revisión: {event.reviewReason}
                </p>
            )}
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
            {review.status === "fulfilled" ? (
                <section className="rounded-xl border bg-white p-5 text-sm">
                    <h2 className="font-semibold">Requisitos para solicitar publicación</h2>
                    <p>
                        Organizador:{" "}
                        {review.value.organizerApproved
                            ? "Aprobado"
                            : "Pendiente de completar/aprobar identidad"}
                        .
                    </p>
                    <p>
                        {review.value.missingFields.length
                            ? `Datos pendientes: ${review.value.missingFields.map(workflowLabel).join(", ")}`
                            : "Datos del evento completos. La API verifica también entradas y ventanas."}
                    </p>
                    {event.reviewStatus === "IN_REVIEW" && (
                        <p>
                            Revisión activa: contenido, entradas y preguntas están bloqueados
                            temporalmente.
                        </p>
                    )}
                </section>
            ) : (
                <FormAlert
                    type="error"
                    message="No se pudieron cargar los requisitos de revisión."
                />
            )}
            {editable ? (
                <EventEditForm key={`${event.id}-${event.contentVersion}`} event={event} />
            ) : (
                <section className="space-y-3 rounded-xl border bg-white p-5">
                    {event.bannerUrl && (
                        <div className="relative aspect-video max-w-2xl">
                            <Image src={event.bannerUrl} alt="" fill className="object-cover" />
                        </div>
                    )}
                    <p className="whitespace-pre-wrap">{event.description ?? "Sin descripción"}</p>
                    <p className="text-sm">
                        {date(event.startsAt)} — {date(event.endsAt)} (Lima)
                    </p>
                    <p className="text-sm">
                        {event.venueName ?? "Sin recinto"} · {event.address ?? "Sin dirección"}
                    </p>
                    <p className="text-sm text-neutral-600">
                        Contenido de solo lectura. Después de publicar, utiliza una propuesta
                        revisada.
                    </p>
                </section>
            )}
            {tickets.status === "fulfilled" ? (
                <TicketConfiguration event={event} tickets={tickets.value} />
            ) : (
                <FormAlert
                    type="error"
                    message="No se pudieron cargar los tipos de entrada. Recarga antes de modificar."
                />
            )}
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
            <Link
                href={`/organizador/eventos/${id}/respuestas`}
                className="inline-block text-sm underline"
            >
                Consultar respuestas confirmadas del formulario
            </Link>
            {event.firstPublishedAt &&
                (changes.status === "fulfilled" ? (
                    <EventChanges event={event} changes={changes.value} />
                ) : (
                    <FormAlert
                        type="error"
                        message="No se pudieron consultar propuestas; recarga antes de preparar otra."
                    />
                ))}
            <EventLifecycleActions event={event} />
        </div>
    );
}
