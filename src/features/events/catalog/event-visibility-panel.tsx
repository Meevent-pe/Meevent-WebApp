import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { z } from "zod";

import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { linkStyle } from "@/features/admissions/components/journey-ui";
import type { settingsSchema, EventVisibility } from "./contracts";
import { VisibilityForm } from "./discovery-controls";

export function allowedEventVisibility(event: EventResponseDto, visibility: EventVisibility) {
    const allowed: EventVisibility[] = [];
    const canChangeVisibility = event.reviewStatus !== "IN_REVIEW";
    if (canChangeVisibility && event.status === "DRAFT" && event.editable) {
        allowed.push("PUBLIC", "UNLISTED", "INVITE_ONLY");
    } else if (
        canChangeVisibility &&
        event.status === "PUBLISHED" &&
        ["UPCOMING", "IN_PROGRESS"].includes(event.situation)
    ) {
        if (visibility === "PUBLIC") allowed.push("UNLISTED", "INVITE_ONLY");
        if (visibility === "UNLISTED") {
            allowed.push("INVITE_ONLY");
            if (event.situation === "UPCOMING" && event.reviewStatus === "APPROVED")
                allowed.push("PUBLIC");
        }
    }
    return allowed.filter((mode) => mode !== visibility);
}

export function EventVisibilityPanel({
    event,
    settings,
}: {
    event: EventResponseDto;
    settings: z.infer<typeof settingsSchema>;
}) {
    const { visibility, categorySlug } = settings;
    const allowed = allowedEventVisibility(event, visibility);
    const canSelect = allowed.length > 0;
    const awaitingPublication = !event.firstPublishedAt || event.status === "DRAFT";

    return (
        <section className="space-y-4">
            <VisibilityForm
                current={visibility}
                allowed={allowed}
                awaitingPublication={awaitingPublication}
            />
            {visibility === "PUBLIC" && categorySlug && (
                <p className="text-sm text-neutral-600">
                    Categoría: {categorySlug.replace(/-/g, " ")}
                </p>
            )}
            {!canSelect && (
                <p className="text-sm text-neutral-600">
                    {event.reviewStatus === "IN_REVIEW"
                        ? "La visibilidad está bloqueada mientras Meevent revisa el evento."
                        : visibility === "INVITE_ONLY" && !awaitingPublication
                          ? "Una vez publicado por invitación, el evento conserva ese acceso. Puedes gestionar quién tiene invitación."
                          : "La visibilidad no se puede cambiar en el estado actual del evento."}
                </p>
            )}
            {!awaitingPublication && visibility === "INVITE_ONLY" && (
                <Link
                    className={`${linkStyle} inline-flex min-h-9 items-center gap-2 text-sm`}
                    href={`/organizador/eventos/${event.id}/invitaciones`}
                >
                    Gestionar invitaciones <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
            )}
        </section>
    );
}
