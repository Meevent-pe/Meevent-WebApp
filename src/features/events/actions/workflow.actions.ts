"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@/features/auth/session.server";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { mapEventError } from "@/features/events/mappers/event-error.mapper";
import { eventApi } from "@/features/events/server/event-api.server";
import { workflowRequest } from "@/features/events/server/workflow-api.server";
import {
    configurationEditable,
    formFieldsSchema,
    ticketInputSchema,
} from "@/features/events/schemas/workflow.schemas";
import type { ActionResult } from "@/shared/types/action-result.types";
import { resultsApi } from "@/features/organizer/server/results-api.server";

export type EventWorkflowResult = ActionResult & {
    ticketCounts?: { paidWeb: number; freeWeb: number; external: number };
};

const blockingOrderStatuses = [
    "PENDING",
    "PENDING_VERIFICATION",
    "PAID",
    "PAID_OVERSOLD",
    "REFUNDED",
];

export async function readEventLifecycleActivity(eventId: number) {
    if (!Number.isSafeInteger(eventId) || eventId <= 0) return null;
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER") return null;

    const token = session.accessToken;
    try {
        const [orders, sales] = await Promise.all([
            Promise.all(
                blockingOrderStatuses.map((status) =>
                    admissionsApi.orders(token, eventId, new URLSearchParams({ status, size: "1" }))
                )
            ),
            resultsApi.sales(token, eventId),
        ]);
        // Each page holds one record, so the page count is also the order count.
        const [pending, verifying, paid, paidOversold, refunded] = orders.map(
            ({ page }) => page.totalPages
        );
        return {
            reservations: pending + verifying,
            purchases: paid + paidOversold + refunded,
            externalTickets: sales.door.tickets,
        };
    } catch {
        return null;
    }
}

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
export async function eventWorkflowAction(
    eventId: number,
    input: unknown
): Promise<EventWorkflowResult> {
    if (!Number.isSafeInteger(eventId) || eventId <= 0)
        return { success: false, message: "Identificador inválido." };
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success)
        return { success: false, message: parsed.error.issues.map((e) => e.message).join(" ") };
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER")
        return { success: false, message: "Inicia sesión como organizador." };
    const command = parsed.data;
    const lifecycleAction = command.kind === "unpublish" || command.kind === "delete";
    try {
        const current = await eventApi.getById(eventId, session.accessToken);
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
        // The lifecycle dialog refreshes after acknowledgment so it can display the outcome.
        if (!lifecycleAction) {
            revalidatePath(`/organizador/eventos/${eventId}`);
            revalidatePath("/organizador/eventos");
            revalidatePath(`/eventos/${current.slug}`);
        }
        return {
            success: true,
            message:
                command.kind === "submit-change"
                    ? "Cambio enviado a revisión; si es esencial, las ventas quedan pausadas."
                    : "Operación realizada correctamente.",
            ...(command.kind === "delete" ? { redirectTo: "/organizador/eventos" } : {}),
        };
    } catch (error) {
        const result = mapEventError(
            error,
            "No se pudo completar la operación. Vuelve a cargar el estado actual."
        );
        if (!lifecycleAction) return result;
        const response = { success: false, message: result.message, code: result.code };
        if (result.code !== "EVENT_HAS_ORDERS") return response;
        const sales = await resultsApi.sales(session.accessToken, eventId).catch(() => null);
        return sales
            ? {
                  ...response,
                  ticketCounts: {
                      paidWeb: sales.web.paidTickets,
                      freeWeb: sales.web.freeTickets,
                      external: sales.door.tickets,
                  },
              }
            : response;
    }
}
