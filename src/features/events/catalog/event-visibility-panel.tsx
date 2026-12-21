import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import type { z } from "zod";

import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { linkStyle } from "@/features/admissions/components/journey-ui";
import type { settingsSchema, EventVisibility } from "./contracts";
import { VisibilityForm } from "./discovery-controls";

export function allowedEventVisibility(
    event: EventResponseDto,
    visibility: EventVisibility,
    updatePending = false
) {
    if (event.salesPaused || updatePending || event.deletedAt !== null) return [];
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
    visibilityLocked = false,
}: {
    event: EventResponseDto;
    settings: z.infer<typeof settingsSchema>;
    visibilityLocked?: boolean;
}) {
    const { visibility } = settings;
    const allowed = allowedEventVisibility(event, visibility, visibilityLocked);
    const canSelect = allowed.length > 0;
    const awaitingPublication = !event.firstPublishedAt || event.status === "DRAFT";

    return (
        <section className="space-y-4">
            <VisibilityForm
                current={visibility}
                allowed={allowed}
                awaitingPublication={awaitingPublication}
            />
            {!canSelect && (
                <p className="flex items-start gap-2 rounded-md bg-neutral-100 p-3 text-sm leading-relaxed text-neutral-700">
                    <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {visibilityLocked || event.salesPaused
                        ? "La visibilidad está bloqueada durante la actualización del evento. Podrás cambiarla cuando se resuelva la revisión y se normalice la venta."
                        : event.reviewStatus === "IN_REVIEW"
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
