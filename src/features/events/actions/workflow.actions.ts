"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@/features/auth/session.server";
import { mapEventError } from "@/features/events/mappers/event-error.mapper";
import { eventApi } from "@/features/events/server/event-api.server";
import { workflowRequest } from "@/features/events/server/workflow-api.server";
import {
    configurationEditable,
    formFieldsSchema,
    ticketInputSchema,
} from "@/features/events/schemas/workflow.schemas";
import type { ActionResult } from "@/shared/types/action-result.types";

const commandSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("create-ticket"), data: ticketInputSchema }),
    z.object({
        kind: z.literal("update-ticket"),
        id: z.number().int().positive(),
        data: ticketInputSchema,
    }),
    z.object({
        kind: z.enum(["delete-ticket", "deactivate-ticket"]),
        id: z.number().int().positive(),
    }),
    z.object({ kind: z.literal("save-form"), data: formFieldsSchema }),
    z.object({
        kind: z.literal("submit-change"),
        id: z.number().int().positive(),
        acknowledge: z.literal(true),
    }),
    z.object({ kind: z.literal("withdraw-change"), id: z.number().int().positive() }),
    z.object({ kind: z.enum(["unpublish", "delete"]) }),
]);
export async function eventWorkflowAction(eventId: number, input: unknown): Promise<ActionResult> {
    if (!Number.isSafeInteger(eventId) || eventId <= 0)
        return { success: false, message: "Identificador inválido." };
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success)
        return { success: false, message: parsed.error.issues.map((e) => e.message).join(" ") };
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER")
        return { success: false, message: "Inicia sesión como organizador." };
    try {
        const current = await eventApi.getById(eventId, session.accessToken);
        const command = parsed.data;
        const initial = configurationEditable(current);
        if (["create-ticket", "delete-ticket", "save-form"].includes(command.kind) && !initial)
            return {
                success: false,
                message:
                    "La configuración inicial está bloqueada por revisión o primera publicación.",
            };
        switch (command.kind) {
            case "create-ticket":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    "/ticket-types",
                    "POST",
                    command.data
                );
                break;
            case "update-ticket": {
                if (current.reviewStatus === "IN_REVIEW")
                    return { success: false, message: "El evento está en revisión activa." };
                // After first publication, only capacity may change, even if withdrawn to DRAFT.
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    `/ticket-types/${command.id}`,
                    "PATCH",
                    initial ? command.data : { quantityTotal: command.data.quantityTotal }
                );
                break;
            }
            case "delete-ticket":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    `/ticket-types/${command.id}`,
                    "DELETE"
                );
                break;
            case "deactivate-ticket":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    `/ticket-types/${command.id}/deactivate`,
                    "POST"
                );
                break;
            case "save-form":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    "/form-schemas",
                    "POST",
                    command.data
                );
                break;
            case "submit-change":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    `/changes/${command.id}/submit`,
                    "POST",
                    { acknowledgeAttendeeImpact: true }
                );
                break;
            case "withdraw-change":
                await workflowRequest(
                    session.accessToken,
                    eventId,
                    `/changes/${command.id}`,
                    "DELETE"
                );
                break;
            case "unpublish":
                await workflowRequest(session.accessToken, eventId, "/unpublish", "POST");
                break;
            case "delete":
                await workflowRequest(session.accessToken, eventId, "", "DELETE");
                break;
        }
        revalidatePath(`/organizador/eventos/${eventId}`);
        revalidatePath("/organizador/eventos");
        revalidatePath(`/eventos/${current.slug}`);
        return {
            success: true,
            message:
                command.kind === "submit-change"
                    ? "Cambio enviado a revisión; si es esencial, las ventas quedan pausadas."
                    : "Operación realizada correctamente.",
            ...(command.kind === "delete" ? { redirectTo: "/organizador/eventos" } : {}),
        };
    } catch (error) {
        return mapEventError(
            error,
            "No se pudo completar la operación. Vuelve a cargar el estado actual."
        );
    }
}

export async function createDraftAction(input: unknown): Promise<ActionResult> {
    const parsed = z.object({ title: z.string().trim().min(3).max(180) }).safeParse(input);
    if (!parsed.success)
        return { success: false, message: "El título debe tener de 3 a 180 caracteres." };
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER")
        return { success: false, message: "Inicia sesión como organizador." };
    try {
        const { backendRequest } = await import("@/shared/services/backend-client.server");
        const { eventResponseDtoSchema } =
            await import("@/features/events/schemas/event-api.schemas");
        const event = eventResponseDtoSchema.parse(
            await backendRequest("/organizer/events", {
                method: "POST",
                headers: { Authorization: `Bearer ${session.accessToken}` },
                body: parsed.data,
            })
        );
        revalidatePath("/organizador/eventos");
        return {
            success: true,
            message: "Borrador creado.",
            redirectTo: `/organizador/eventos/${event.id}`,
        };
    } catch (error) {
        return mapEventError(error, "No se pudo crear el borrador.");
    }
}
