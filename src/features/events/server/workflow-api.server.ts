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
    answers: async (token: string, id: number, page: number, size = 20) =>
        answersPageSchema.parse(
            await workflowRequest(token, id, `/form-responses?page=${page}&size=${size}`)
        ),
    answerSummary: async (token: string, id: number, attendedOnly: boolean) =>
        z
            .array(
                z.object({
                    schemaId: z.number().int(),
                    schemaVersion: z.number().int(),
                    key: z.string(),
                    label: z.string(),
                    type: z.string(),
                    confirmedOrders: z.number(),
                    answeredOrders: z.number(),
                    optionCounts: z.record(z.string(), z.number()),
                })
            )
            .parse(
                await workflowRequest(
                    token,
                    id,
                    `/form-responses/summary?attendedOnly=${attendedOnly}`
                )
            ),
};
