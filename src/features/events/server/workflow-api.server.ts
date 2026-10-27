import "server-only";
import { z } from "zod";
import { backendRequest } from "@/shared/services/backend-client.server";
import {
    answersPageSchema,
    changeSchema,
    eventReviewSchema,
    formSchema,
    ticketSchema,
} from "@/features/events/schemas/workflow.schemas";

export async function workflowRequest(
    token: string,
    eventId: number,
    suffix: string,
    method = "GET",
    body?: unknown
) {
    return backendRequest<unknown>(`/organizer/events/${eventId}${suffix}`, {
        method,
        body,
        headers: { Authorization: `Bearer ${token}` },
    });
}
export const workflowApi = {
    review: async (token: string, id: number) =>
        eventReviewSchema.parse(await workflowRequest(token, id, "/review")),
    tickets: async (token: string, id: number) =>
        z.array(ticketSchema).parse(await workflowRequest(token, id, "/ticket-types")),
    form: async (token: string, id: number) => {
        const result = await workflowRequest(token, id, "/form-schemas");
        return result === undefined ? null : formSchema.parse(result);
    },
    changes: async (token: string, id: number) =>
        z.array(changeSchema).parse(await workflowRequest(token, id, "/changes")),
    answers: async (token: string, id: number, page: number) =>
        answersPageSchema.parse(
            await workflowRequest(token, id, `/form-responses?page=${page}&size=20`)
        ),
};
