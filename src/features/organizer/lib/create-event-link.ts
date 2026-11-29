import { registrationHref } from "@/features/auth/lib/auth-navigation";
import type { UserRole } from "@/features/auth/lib/session-claims";

export function createEventHref(role?: UserRole) {
    if (role === "ORGANIZER") return "/organizador/eventos/nuevo";
    return role === "ATTENDEE"
        ? "/organizador/activacion"
        : registrationHref("/organizador/activacion");
}
