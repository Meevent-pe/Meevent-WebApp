import type { UserRole } from "@/features/auth/lib/session-claims";
import { readTicketSelection } from "../../checkout/ticket-selection.ts";

const ORGANIZER_DASHBOARD_ROUTE = "/organizador/resumen";
export const EVENT_RETURN_PATH_HEADER = "x-meevent-event-path";

export function getAuthenticatedHome(role: UserRole) {
    if (role === "ORGANIZER") return ORGANIZER_DASHBOARD_ROUTE;
    return role === "ATTENDEE" ? "/cuenta/entradas" : "/";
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
        /^\/organizador\/(?:activacion|ajustes|resumen|perfil|resultados(?:\/datos-de-abono)?|eventos(?:\/nuevo|\/\d{1,16}(?:\/(?:respuestas|resultados|pedidos(?:\/ventas-externas\/\d{1,16})?|invitaciones|ingreso(?:\/\d{1,16})?|ventas-externas(?:\/\d{1,16})?))?)?)$/;
    return account.test(path) || organizer.test(path) ? path : eventReturnPath(value);
}

export function registrationJourney(value: unknown) {
    const next = journeyReturnPath(value);
    const organizer = next?.startsWith("/organizador/");
    return {
        accountType: organizer ? "ORGANIZER" : "ATTENDEE",
        next: organizer || next?.startsWith("/eventos/") ? next : undefined,
    } as const;
}

export function registrationHref(destination?: string) {
    const { next } = registrationJourney(destination);
    return next ? "/registro?" + new URLSearchParams({ next }) : "/registro";
}

export function eventReturnPath(value: unknown) {
    if (typeof value !== "string") return undefined;
    const path = value.replace(
        /^\/events\/([a-z0-9-]{1,120})(\/register)?$/,
        (_, slug: string, registration: string | undefined) =>
            "/eventos/" + slug + (registration ? "/inscripcion" : "")
    );
    const [pathname, query, extra] = path.split("?");
    if (!/^\/eventos\/[a-z0-9-]{1,120}(?:\/inscripcion)?$/.test(pathname) || extra !== undefined)
        return;
    if (query === undefined) return pathname;
    if (!pathname.endsWith("/inscripcion")) return;
    const params = new URLSearchParams(query);
    const selection = readTicketSelection(params.get("entradas"));
    if ([...params.keys()].length === 1 && Object.keys(selection).length) {
        return pathname + "?" + new URLSearchParams({ entradas: params.get("entradas")! });
    }
}
