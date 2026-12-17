import "server-only";

import { cache } from "react";
import { eventApi } from "@/features/events/server/event-api.server";
import { organizerDiscoveryApi } from "@/features/events/catalog/catalog-api.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";

// Share read requests between the event layout and its active page.
export const readEventForOrganizerView = cache(eventApi.getById);
export const readEventVisibilityForOrganizerView = cache(organizerDiscoveryApi.settings);

export const readEventPublicationForOrganizerView = cache(async (token: string, id: number) => {
    const [review, tickets] = await Promise.allSettled([
        workflowApi.review(token, id),
        workflowApi.tickets(token, id),
    ]);
    const now = Date.now();
    const readiness = {
        organizer: review.status === "fulfilled" ? review.value.organizerApproved : null,
        details: review.status === "fulfilled" ? review.value.missingFields.length === 0 : null,
        tickets:
            tickets.status === "fulfilled"
                ? tickets.value.some((ticket) => {
                      const closesAt = ticket.effectiveSalesEndAt ?? ticket.salesEndAt;
                      return (
                          ticket.isActive &&
                          ticket.quantityAvailable > 0 &&
                          (closesAt === null || Date.parse(closesAt) > now)
                      );
                  })
                : null,
    };

    return { review, tickets, readiness, now };
});

export type EventPublicationReadiness = Awaited<
    ReturnType<typeof readEventPublicationForOrganizerView>
>["readiness"];
