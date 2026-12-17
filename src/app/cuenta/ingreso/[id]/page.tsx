import { ScanLine } from "lucide-react";
import { notFound } from "next/navigation";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import {
    JourneyBack,
    JourneyHeading,
    panel,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { Scanner } from "@/features/admissions/components/scanner";
import { numberId } from "@/features/admissions/lib/view";

export const metadata = { ...privatePage, title: "Escanear entradas | Meevent" };

export default async function StaffScannerPage({ params }: { params: Promise<{ id: string }> }) {
    const id = numberId((await params).id);
    if (!id) notFound();
    const path = `/cuenta/ingreso/${id}`;
    const session = await requireJourneySession(path);
    const assignments = await loadJourney(path, () =>
        admissionsApi.assignments(session.accessToken)
    );
    const event = assignments.find((item) => item.eventId === id);
    if (!event) notFound();
    return (
        <>
            <JourneyBack href="/cuenta/ingreso">Volver a eventos asignados</JourneyBack>
            <JourneyHeading
                icon={<ScanLine className="size-5" aria-hidden="true" />}
                title={event.title}
            >
                <p>El escaneo abre una hora antes del inicio y cierra una hora después del fin.</p>
            </JourneyHeading>
            <div className={panel}>
                <Scanner eventId={id} timezone={event.timezone} />
            </div>
        </>
    );
}
