import { notFound } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { readEvent } from "@/features/events/catalog/read-event.server";
import { PublicEventView } from "@/features/events/components/public-event-view";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { readEventForOrganizerView } from "@/features/organizer/server/event-view.server";
import { FormAlert } from "@/shared/components/forms/form-alert";

export const metadata = {
    title: "Previsualización del evento | Meevent",
    robots: { index: false, follow: false },
};

export default async function EventPreviewDocument({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const id = Number((await params).id);
    const session = await getSession();
    if (session?.role !== "ORGANIZER" || !Number.isSafeInteger(id) || id <= 0) notFound();

    const token = session.accessToken;
    const event = await readEventForOrganizerView(id, token).catch(() => null);
    if (!event || event.deletedAt) notFound();

    if (event.status !== "DRAFT") {
        const published = await readEvent(event.slug, token).catch(() => null);
        if (published) return <PublicEventView event={published} preview />;
    }

    const [ticketResult, profileResult] = await Promise.allSettled([
        workflowApi.tickets(token, id),
        organizerApi.getCurrent(token),
    ]);
    if (ticketResult.status === "rejected") {
        return (
            <main className="p-4">
                <FormAlert
                    type="error"
                    message="No se pudieron cargar las entradas para la previsualización."
                />
            </main>
        );
    }
    const tickets = ticketResult.value.filter(({ isActive }) => isActive);
    const profile = profileResult.status === "fulfilled" ? profileResult.value : null;
    const publicationStatus = event.status === "DRAFT" ? "PUBLISHED" : event.status;

    return (
        <PublicEventView
            preview
            event={{
                slug: event.slug,
                title: event.title,
                description: event.description,
                bannerUrl: event.bannerUrl,
                startDate: event.startsAt,
                endDate: event.endsAt,
                location: [event.venueName, event.address].filter(Boolean).join(" · ") || null,
                latitude: event.latitude,
                longitude: event.longitude,
                publicationStatus,
                situation: event.situation,
                salesEnabled: event.status === "DRAFT" || event.salesEnabled,
                cancellationReason: event.cancellationReason,
                organizerDisplayName: profile?.displayName ?? null,
                organizerVerified: profile?.verified ?? false,
                salesBlockReason: event.salesPaused ? "EVENT_UPDATE_PENDING" : null,
                availability:
                    tickets.length && tickets.every(({ salesStatus }) => salesStatus === "SOLD_OUT")
                        ? "SOLD_OUT"
                        : "",
                ticketTypes: tickets,
            }}
        />
    );
}
