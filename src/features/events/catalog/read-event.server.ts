import "server-only";

import { cache } from "react";
import { getSession } from "@/features/auth/session.server";
import { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";

export const readEvent = cache(async (slug: string, token?: string) =>
    publicEventSchema.parse(
        await backendRequest(`/public/events/${encodeURIComponent(slug)}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        })
    )
);

export async function readEventForVisitor(slug: string) {
    const session = await getSession();
    if (!session) return { event: await readEvent(slug), session: null };
    try {
        return { event: await readEvent(slug, session.accessToken), session };
    } catch (error) {
        if (session && error instanceof BackendApiError && error.status === 401) {
            return { event: await readEvent(slug), session: null };
        }
        throw error;
    }
}
