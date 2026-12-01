import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE_NAME } from "@/features/auth/constants/auth-cookies";
import { getAuthenticatedHome, journeyReturnPath } from "@/features/auth/lib/auth-navigation";
import { accountApi } from "@/features/auth/server/account-api.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import {
    isSessionExpired,
    readSessionClaims,
    type SessionClaims,
} from "@/features/auth/lib/session-claims";

const GUEST_ROUTES = new Set(["/iniciar-sesion", "/registro", "/recuperar-contrasena"]);
const ORGANIZER_ONBOARDING_ROUTE = "/organizador/activacion";

function readSession(request: NextRequest): SessionClaims | null {
    const accessToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!accessToken) {
        return null;
    }

    try {
        const claims = readSessionClaims(accessToken);
        return isSessionExpired(claims) ? null : claims;
    } catch {
        return null;
    }
}

function clearInvalidSession(
    response: NextResponse,
    request: NextRequest,
    session: SessionClaims | null
) {
    if (request.cookies.has(SESSION_COOKIE_NAME) && !session) {
        response.cookies.delete(SESSION_COOKIE_NAME);
    }

    return response;
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const session = readSession(request);

    if (GUEST_ROUTES.has(pathname)) {
        // Un JWT revocado puede seguir teniendo claims y expiración válidos.
        // Verificarlo evita el bucle dashboard -> login -> dashboard.
        if (session) {
            try {
                await accountApi.loginMethods(request.cookies.get(SESSION_COOKIE_NAME)!.value);
            } catch (error) {
                const response = NextResponse.next();
                if (error instanceof BackendApiError && error.status === 401)
                    response.cookies.delete(SESSION_COOKIE_NAME);
                return response;
            }
        }
        const response = session
            ? NextResponse.redirect(
                  new URL(
                      journeyReturnPath(request.nextUrl.searchParams.get("next")) ??
                          getAuthenticatedHome(session.role),
                      request.url
                  )
              )
            : NextResponse.next();

        return clearInvalidSession(response, request, session);
    }

    if (pathname === "/cuenta/ajustes" && !session) {
        const loginUrl = new URL("/iniciar-sesion", request.url);
        loginUrl.searchParams.set("next", pathname);
        return clearInvalidSession(NextResponse.redirect(loginUrl), request, session);
    }

    if (pathname === ORGANIZER_ONBOARDING_ROUTE) {
        if (!session) {
            const loginUrl = new URL("/iniciar-sesion", request.url);
            loginUrl.searchParams.set("next", ORGANIZER_ONBOARDING_ROUTE);

            return clearInvalidSession(NextResponse.redirect(loginUrl), request, session);
        }

        if (session.role !== "ATTENDEE") {
            return NextResponse.redirect(new URL(getAuthenticatedHome(session.role), request.url));
        }
    }

    if (pathname.startsWith("/organizador/") && pathname !== ORGANIZER_ONBOARDING_ROUTE) {
        if (!session) {
            const loginUrl = new URL("/iniciar-sesion", request.url);
            loginUrl.searchParams.set("next", pathname);

            return clearInvalidSession(NextResponse.redirect(loginUrl), request, session);
        }

        if (session.role === "ATTENDEE") {
            return NextResponse.redirect(new URL(ORGANIZER_ONBOARDING_ROUTE, request.url));
        }

        if (session.role !== "ORGANIZER") {
            return NextResponse.redirect(new URL("/", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/iniciar-sesion",
        "/registro",
        "/recuperar-contrasena",
        "/cuenta/ajustes",
        "/organizador/:path*",
    ],
};
