import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { BackendApiError } from "@/shared/services/backend-client.server";

export const requireOrganizerProfile = cache(async function requireOrganizerProfile() {
    const session = await getSession();
    if (!session) redirect("/iniciar-sesion?next=/organizador/resumen");
    if (session.role === "ATTENDEE") redirect("/organizador/activacion");
    if (session.role !== "ORGANIZER") redirect("/");
    try {
        return await organizerApi.getCurrent(session.accessToken);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/organizador/resumen");
        throw error;
    }
});
