import { CalendarPlus } from "lucide-react";
import type { Metadata } from "next";
import { JourneyBack } from "@/features/admissions/components/journey-ui";
import { OrganizerEventHeading } from "@/features/organizer/components/organizer-event-heading";

import { EventCreateForm } from "@/features/events/components/event-create-form";
import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";

export const metadata: Metadata = {
    title: "Crear evento | Meevent",
    robots: { index: false, follow: false },
};

export default async function CreateEventPage() {
    await requireOrganizerProfile();
    const filters = await catalogApi.filters().catch(() => null);
    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <JourneyBack href="/organizador/eventos">Mis eventos</JourneyBack>
            <OrganizerEventHeading
                title="Crear evento"
                icon={<CalendarPlus className="size-5" aria-hidden="true" />}
                description="Empieza con un título. Guarda un borrador o completa los datos para configurar las entradas."
            />

            <EventCreateForm categories={filters?.categories ?? []} />
        </div>
    );
}
