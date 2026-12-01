import "server-only";

import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { admissionsApi } from "./admissions-api.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { checkInWindow } from "../lib/view";

export async function requireJourneySession(returnTo: string) {
    const session = await getSession();
    if (!session) redirect(`/iniciar-sesion?next=${encodeURIComponent(returnTo)}`);
    return session;
}

export async function loadJourney<T>(returnTo: string, load: () => Promise<T>) {
    try {
        return await load();
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect(`/iniciar-sesion?next=${encodeURIComponent(returnTo)}`);
        throw error;
    }
}

export async function checkInLinkAvailable(token: string) {
    try {
        const events = await admissionsApi.assignments(token);
        const now = Date.now();
        return events.some(
            (event) => checkInWindow(event.startsAt, event.endsAt, now)?.closed === false
        );
    } catch {
        return false;
    }
}

export async function staffAssignments(token: string) {
    const events = await admissionsApi.assignments(token);
    const now = Date.now();
    return events.map((event) => ({
        ...event,
        window: checkInWindow(event.startsAt, event.endsAt, now),
    }));
}
