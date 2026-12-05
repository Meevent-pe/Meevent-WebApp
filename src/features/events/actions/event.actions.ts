"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSession } from "@/features/auth/session.server";
import { mapEventError } from "@/features/events/mappers/event-error.mapper";
import {
    toEventCreateRequestDto,
    toEventUpdateRequestDto,
} from "@/features/events/mappers/event-request.mapper";
import {
    eventCreateSchema,
    eventDraftCreateSchema,
    eventDraftUpdateSchema,
    eventUpdateSchema,
} from "@/features/events/schemas/event.schemas";
import { eventApi } from "@/features/events/server/event-api.server";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import { workflowRequest } from "@/features/events/server/workflow-api.server";
import type { ActionResult } from "@/shared/types/action-result.types";

const eventIdSchema = z.number().int().positive();

type SessionData = NonNullable<Awaited<ReturnType<typeof getSession>>>;
type OrganizerAuthorization =
    | { authorized: true; session: SessionData }
    | { authorized: false; result: ActionResult };

async function getOrganizerSession(): Promise<OrganizerAuthorization> {
    const session = await getSession();
    if (!session) {
        return {
            authorized: false,
            result: {
                success: false,
                message: "Tu sesión expiró. Inicia sesión nuevamente.",
            } satisfies ActionResult,
        };
    }

    if (session.role !== "ORGANIZER") {
        return {
            authorized: false,
            result: {
                success: false,
                message: "Solo los organizadores pueden gestionar eventos.",
            } satisfies ActionResult,
        };
    }

    return { authorized: true, session };
}

function revalidateEventPaths(eventId: number) {
    revalidatePath("/organizador/eventos");
    revalidatePath(`/organizador/eventos/${eventId}`);
}

export async function createEventAction(
    input: unknown,
    intention: "draft" | "continue"
): Promise<ActionResult> {
    const complete = intention === "continue";
    const parsed = (complete ? eventCreateSchema : eventDraftCreateSchema).safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    const authorization = await getOrganizerSession();
    if (!authorization.authorized) {
        return authorization.result;
    }

    try {
        const event = await eventApi.create(
            toEventCreateRequestDto(parsed.data),
            authorization.session.accessToken
        );
        revalidatePath("/organizador/eventos");

        return {
            success: true,
            message: "El evento fue creado correctamente como borrador.",
            redirectTo: complete
                ? "/organizador/eventos/" + event.id + "#entradas"
                : "/organizador/eventos?created=1",
        };
    } catch (error) {
        return mapEventError(error, "No se pudo crear el evento.");
    }
}

export async function updateEventAction(eventId: number, input: unknown): Promise<ActionResult> {
    const parsedId = eventIdSchema.safeParse(eventId);
    if (!parsedId.success) {
        return { success: false, message: "El identificador del evento no es válido." };
    }

    const parsed = eventDraftUpdateSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    const authorization = await getOrganizerSession();
    if (!authorization.authorized) {
        return authorization.result;
    }

    try {
        const current = await eventApi.getById(parsedId.data, authorization.session.accessToken);
        if (
            !current.editable ||
            current.firstPublishedAt !== null ||
            current.reviewStatus === "IN_REVIEW"
        ) {
            return {
                success: false,
                message:
                    "Este evento no admite edición directa. Revisa su estado o prepara una propuesta de cambio.",
            };
        }

        if (current.salesOpenAt && parsed.data.salesOpenAt === "") {
            return {
                success: false,
                message: "La API actual no permite retirar un periodo de ventas ya configurado.",
                fieldErrors: {
                    salesOpenAt: "Puedes modificar la fecha, pero no dejarla vacía.",
                },
            };
        }
        if (current.salesCloseAt && parsed.data.salesCloseAt === "") {
            return {
                success: false,
                message: "La API actual no permite retirar un periodo de ventas ya configurado.",
                fieldErrors: {
                    salesCloseAt: "Puedes modificar la fecha, pero no dejarla vacía.",
                },
            };
        }

        const payload = toEventUpdateRequestDto(parsed.data, current);
        if (Object.keys(payload).length === 0) {
            return { success: true, message: "No hay cambios pendientes por guardar." };
        }

        await eventApi.update(parsedId.data, payload, authorization.session.accessToken);
        revalidateEventPaths(parsedId.data);

        return { success: true, message: "Los cambios del evento se guardaron correctamente." };
    } catch (error) {
        return mapEventError(error, "No se pudo actualizar el evento.");
    }
}

export async function publishEventAction(eventId: number): Promise<ActionResult> {
    const parsedId = eventIdSchema.safeParse(eventId);
    if (!parsedId.success) {
        return { success: false, message: "El identificador del evento no es válido." };
    }

    const authorization = await getOrganizerSession();
    if (!authorization.authorized) {
        return authorization.result;
    }

    try {
        await eventApi.publish(parsedId.data, authorization.session.accessToken);
        revalidateEventPaths(parsedId.data);
        return {
            success: true,
            message: "Solicitud enviada a revisión. El evento aún no está publicado.",
        };
    } catch (error) {
        return mapEventError(error, "No se pudo publicar el evento.");
    }
}

export async function cancelEventAction(
    eventId: number,
    reason: string,
    acknowledgeAttendeeImpact: boolean
): Promise<ActionResult> {
    const parsedId = eventIdSchema.safeParse(eventId);
    if (!parsedId.success) {
        return { success: false, message: "El identificador del evento no es válido." };
    }

    const authorization = await getOrganizerSession();
    if (!authorization.authorized) {
        return authorization.result;
    }

    try {
        if (!reason.trim() || reason.trim().length > 1000 || !acknowledgeAttendeeImpact)
            return {
                success: false,
                message: "Indica el motivo y reconoce el impacto sobre los asistentes.",
            };
        await eventApi.cancel(parsedId.data, authorization.session.accessToken, {
            reason: reason.trim(),
            acknowledgeAttendeeImpact,
        });
        revalidateEventPaths(parsedId.data);
        return { success: true, message: "El evento fue cancelado correctamente." };
    } catch (error) {
        return mapEventError(error, "No se pudo cancelar el evento.");
    }
}

export async function proposeEventChangeAction(
    eventId: number,
    sourceVersion: number,
    reason: string,
    input: unknown
): Promise<ActionResult> {
    const parsed = eventUpdateSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    if (
        !eventIdSchema.safeParse(eventId).success ||
        !Number.isSafeInteger(sourceVersion) ||
        sourceVersion < 0 ||
        !reason.trim() ||
        reason.trim().length > 2000
    )
        return {
            success: false,
            message: "Indica un motivo válido y vuelve a cargar la versión del evento.",
        };
    const authorization = await getOrganizerSession();
    if (!authorization.authorized) return authorization.result;
    try {
        const current = await eventApi.getById(eventId, authorization.session.accessToken);
        if (current.contentVersion !== sourceVersion)
            return {
                success: false,
                message: "El contenido cambió. Recarga antes de preparar otra propuesta.",
            };
        const changes = toEventUpdateRequestDto(parsed.data, current);
        if (!Object.keys(changes).length)
            return { success: false, message: "No hay cambios para proponer." };
        await workflowRequest(authorization.session.accessToken, eventId, "/changes", "POST", {
            changes,
            sourceVersion,
            reason: reason.trim(),
            acknowledgeAttendeeImpact: false,
        });
        revalidateEventPaths(eventId);
        return {
            success: true,
            message:
                "Propuesta privada guardada. Todavía no se envió a revisión ni se pausaron ventas.",
        };
    } catch (error) {
        return mapEventError(error, "No se pudo preparar la propuesta.");
    }
}
