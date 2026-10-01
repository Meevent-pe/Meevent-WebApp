import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { BackendApiError } from "@/shared/services/backend-client.server";

export async function requireOrganizerProfile() {
    const session = await getSession();
    if (!session) redirect("/login?next=/organizer/dashboard");
    if (session.role === "ATTENDEE") redirect("/organizer/onboarding");
    if (session.role !== "ORGANIZER") redirect("/");
    try {
        return await organizerApi.getCurrent(session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/login?next=/organizer/dashboard");
        throw error;
    }
}
