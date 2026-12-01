import type { UserRole } from "@/features/auth/lib/session-claims";

const ORGANIZER_DASHBOARD_ROUTE = "/organizador/resumen";

export function getAuthenticatedHome(role: UserRole) {
    return role === "ORGANIZER" ? ORGANIZER_DASHBOARD_ROUTE : "/";
}

export function journeyReturnPath(value: unknown) {
    if (typeof value !== "string") return undefined;
    const path = value
        .replace(/^\/account\/settings$/, "/cuenta/ajustes")
        .replace(/^\/account\/check-in(?=\/|$)/, "/cuenta/ingreso")
        .replace(/^\/account\/tickets(?=\/|$)/, "/cuenta/entradas")
        .replace(/^(\/cuenta\/entradas\/[^/]+)\/refunds$/, "$1/reembolsos")
        .replace(/^\/organizer\/dashboard$/, ORGANIZER_DASHBOARD_ROUTE)
        .replace(/^\/organizer\/profile$/, "/organizador/perfil")
        .replace(/^\/organizer\/onboarding$/, "/organizador/activacion")
        .replace(/^\/organizer\/payout-settings$/, "/organizador/resultados/datos-de-abono")
        .replace(/^\/organizer\/resultados$/, "/organizador/resultados")
        .replace(/^\/organizer\/events(?=\/|$)/, "/organizador/eventos")
        .replace(/^\/organizador\/eventos\/new$/, "/organizador/eventos/nuevo")
        .replace(/^(\/organizador\/eventos\/\d+)\/responses$/, "$1/respuestas");
    const account =
        /^\/cuenta\/(?:ajustes|entradas(?:\/[a-zA-Z0-9-]{1,80}\/reembolsos)?|ingreso(?:\/\d{1,16})?)$/;
    const organizer =
        /^\/organizador\/(?:activacion|resumen|perfil|resultados(?:\/datos-de-abono)?|eventos(?:\/nuevo|\/\d{1,16}(?:\/(?:respuestas|resultados|pedidos|invitaciones|ingreso(?:\/\d{1,16})?|ventas-externas(?:\/\d{1,16})?))?)?)$/;
    return account.test(path) || organizer.test(path) ? path : eventReturnPath(value);
}

export function eventReturnPath(value: unknown) {
    if (typeof value !== "string") return undefined;
    const path = value.replace(
        /^\/events\/([a-z0-9-]{1,120})(\/register)?$/,
        (_, slug: string, registration: string | undefined) =>
            "/eventos/" + slug + (registration ? "/inscripcion" : "")
    );
    return /^\/eventos\/[a-z0-9-]{1,120}(?:\/inscripcion)?$/.test(path) ? path : undefined;
}
