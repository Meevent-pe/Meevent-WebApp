import Link from "next/link";
import { ArrowRight, Check, Circle } from "lucide-react";

import type { EventResponseDto } from "@/features/events/types/event-api.types";
import type { EventPublicationReadiness } from "@/features/organizer/server/event-view.server";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { RequestEventPublication } from "./request-event-publication";
import { EventSaveNotice, SaveEventDetails } from "./event-configuration-save";
import { OrganizerEventActions } from "./organizer-event-actions";
import styles from "./event-configuration-accordion.module.css";

export function draftPublicationStage(event: EventResponseDto) {
    if (event.status !== "DRAFT" || event.deletedAt || event.situation === "FINISHED") return null;
    return event.reviewStatus === "PENDING" || event.reviewStatus === "IN_REVIEW"
        ? "review"
        : "requirements";
}

export function EventPublicationProgress({ readiness }: { readiness: EventPublicationReadiness }) {
    const requirements = [readiness.organizer, readiness.details, readiness.tickets];
    const total = requirements.length;
    const complete = requirements.filter((requirement) => requirement === true).length;
    const unknown = requirements.includes(null);
    const label = unknown
        ? complete + " de " + total + " datos obligatorios confirmados"
        : complete + " de " + total + " datos obligatorios completados";

    return (
        <div className="w-full space-y-1.5">
            <p
                aria-hidden="true"
                className="text-center text-xs font-semibold whitespace-nowrap text-neutral-700"
            >
                {complete} de {total} {unknown ? "confirmados" : "listos"}
            </p>
            <div
                role="progressbar"
                aria-label="Avance para publicar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={unknown ? undefined : complete}
                aria-valuetext={label}
                className="grid h-1.5 grid-cols-3 gap-1 rounded-full"
            >
                {requirements.map((_, index) => (
                    <span
                        key={index}
                        className={cn(
                            "rounded-full",
                            index < complete ? "bg-meevent-ink" : "bg-neutral-200"
                        )}
                    />
                ))}
            </div>
        </div>
    );
}

export function PublicationRequirementStatus({ complete }: { complete: boolean | null }) {
    const Icon = complete ? Check : Circle;
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-[11px] leading-none font-medium sm:px-2.5 sm:text-xs",
                complete ? "bg-emerald-50 text-emerald-800" : "bg-neutral-100 text-neutral-700"
            )}
        >
            <Icon aria-hidden="true" className="size-3" />
            {complete === null ? "Sin confirmar" : complete ? "Listo" : "Pendiente"}
        </span>
    );
}

export function EventPublicationFooter({
    event,
    readiness,
    stage,
    formId,
    canDelete,
    canSaveVisibility,
}: {
    event: EventResponseDto;
    readiness: EventPublicationReadiness;
    stage: ReturnType<typeof draftPublicationStage>;
    formId?: string;
    canDelete: boolean;
    canSaveVisibility: boolean;
}) {
    if (stage !== "requirements" && !canDelete && !formId && !canSaveVisibility) return null;
    const ready = Object.values(readiness).every((requirement) => requirement === true);
    const next = [
        { done: readiness.details, href: "#datos", label: "Completar datos" },
        { done: readiness.tickets, href: "#entradas", label: "Configurar entradas" },
        { done: readiness.organizer, href: "/organizador/perfil", label: "Ver mi perfil" },
    ].find(({ done }) => done === false);
    const className = cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        "text-neutral-700 max-sm:h-7 max-sm:px-1.5 max-sm:text-xs"
    );
    const canSave = Boolean(formId || canSaveVisibility);
    const nextStep = stage === "requirements" && next;
    const actionsRow = nextStep
        ? "row-start-2 lg:row-start-1"
        : canSave
          ? "row-start-1 sm:row-start-2 lg:row-start-1"
          : "row-start-1";

    return (
        <footer aria-label="Acciones del evento" className={styles.publicationBar}>
            <div className="mx-auto grid w-full max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5 px-3 py-2.5 sm:px-6 md:px-8 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:gap-x-3 lg:py-3">
                <div className={cn("col-start-1", actionsRow)}>
                    {canDelete && <OrganizerEventActions id={event.id} title={event.title} />}
                </div>
                {nextStep && (
                    <div className="col-start-1 row-start-1 lg:col-start-2">
                        {nextStep.href.startsWith("#") ? (
                            <a href={nextStep.href} className={className}>
                                {nextStep.label}{" "}
                                <ArrowRight aria-hidden="true" className="size-4" />
                            </a>
                        ) : (
                            <Link href={nextStep.href} className={className}>
                                {nextStep.label}{" "}
                                <ArrowRight aria-hidden="true" className="size-4" />
                            </Link>
                        )}
                    </div>
                )}
                {canSave && <EventSaveNotice />}
                <div
                    className={cn(
                        "col-start-2 flex flex-wrap items-center justify-end gap-1.5 lg:col-start-4 lg:gap-2",
                        actionsRow
                    )}
                >
                    {canSave && <SaveEventDetails formId={formId} />}
                    {stage === "requirements" && (
                        <RequestEventPublication eventId={event.id} ready={ready} />
                    )}
                </div>
            </div>
        </footer>
    );
}
