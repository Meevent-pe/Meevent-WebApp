import { History } from "lucide-react";
import { notFound } from "next/navigation";
import {
    eventSection,
    OrganizerEventHeading,
} from "@/features/organizer/components/organizer-event-heading";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { JourneyBack, privatePage } from "@/features/admissions/components/journey-ui";
import { displayDate, numberId } from "@/features/admissions/lib/view";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const metadata = { ...privatePage, title: "Historial de ingreso | Meevent" };

export default async function AdmissionHistory({
    params,
}: {
    params: Promise<{ id: string; ticketId: string }>;
}) {
    const ids = await params;
    const id = numberId(ids.id);
    const ticketId = numberId(ids.ticketId);
    if (!id || !ticketId) notFound();
    const path = `/organizador/eventos/${id}/ingreso/${ticketId}`;
    const session = await requireJourneySession(path);
    const history = await loadJourney(path, () =>
        admissionsApi.history(session.accessToken, id, ticketId)
    ).catch((error: unknown) => {
        if (error instanceof BackendApiError && [403, 404].includes(error.status)) notFound();
        throw error;
    });
    return (
        <div className="space-y-6">
            <OrganizerEventHeading
                appearance="plain"
                icon={<History className="size-5" aria-hidden="true" />}
                title="Historial de ingreso"
                action={
                    <JourneyBack href={`/organizador/eventos/${id}/ingreso#lista-de-puerta`}>
                        Volver a lista de puerta
                    </JourneyBack>
                }
            >
                <p>Entrada #{ticketId}</p>
            </OrganizerEventHeading>
            <section className={eventSection}>
                <h3 className="text-lg font-semibold tracking-tight text-neutral-900">
                    Cambios registrados
                </h3>
                {history.length === 0 && <p>No hay correcciones registradas.</p>}
                <ul className="divide-y">
                    {history.map((change) => (
                        <li className="py-3 text-sm" key={change.requestId}>
                            <p>
                                {change.action === "ADMIT" ? "Ingreso manual" : "Ingreso revertido"}{" "}
                                · {displayDate(change.recordedAt)} · Usuario #{change.actorUserId}
                            </p>
                            <p>{change.reason}</p>
                            {change.previousUsedAt && (
                                <p>
                                    Ingreso anterior: {displayDate(change.previousUsedAt)}
                                    {change.previousUserId
                                        ? ` · Usuario #${change.previousUserId}`
                                        : ""}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
