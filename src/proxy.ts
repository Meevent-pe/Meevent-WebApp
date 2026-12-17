import { NextResponse, type NextRequest } from "next/server";

import { authLinkCookie, authLinkIdSchema, authLinkPaths } from "@/features/auth/lib/auth-link";
import { SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/features/auth/constants/auth-cookies";
import {
    EVENT_RETURN_PATH_HEADER,
    eventReturnPath,
    getAuthenticatedHome,
    journeyReturnPath,
} from "@/features/auth/lib/auth-navigation";
import { accountApi } from "@/features/auth/server/account-api.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import {
    verificationCookieName,
    verificationTokenSchema,
} from "@/features/checkout/order-verification";
import {
    isSessionExpired,
    readSessionClaims,
    type SessionClaims,
} from "@/features/auth/lib/session-claims";

const GUEST_ROUTES = new Set(["/iniciar-sesion", "/registro", "/recuperar-contrasena"]);
const ORGANIZER_ONBOARDING_ROUTE = "/organizador/activacion";
const ORDER_VERIFICATION_ROUTE = "/pedidos/verificar";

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
        response.cookies.set(SESSION_COOKIE_NAME, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
    }

    return response;
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (pathname === "/mockServiceWorker.js" && process.env.NODE_ENV === "production") {
        return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    const authLink =
        pathname === authLinkPaths.reset || pathname === "/reset-password"
            ? "reset"
            : pathname === authLinkPaths.verify || pathname === "/verify-email"
              ? "verify"
              : null;
    if (authLink && request.method === "GET" && request.nextUrl.searchParams.has("token")) {
        const url = request.nextUrl.clone();
        url.pathname = authLinkPaths[authLink];
        const values = url.searchParams.getAll("token");
        const token = authLinkIdSchema.safeParse(values.length === 1 ? values[0] : undefined);
        url.search = "";
        const requestId = crypto.randomUUID();
        if (token.success) url.searchParams.set("solicitud", requestId);
        const response = NextResponse.redirect(url, 303);
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        if (token.success) {
            response.cookies.set({
                ...authLinkCookie(authLink),
                value: [requestId, token.data].join("."),
                maxAge: 1800,
            });
        }
        return response;
    }
    if (authLink && pathname !== authLinkPaths[authLink]) {
        const url = request.nextUrl.clone();
        url.pathname = authLinkPaths[authLink];
        return NextResponse.redirect(url, 307);
    }
    if (
        (pathname === ORDER_VERIFICATION_ROUTE || pathname === "/orders/verify") &&
        request.method === "GET" &&
        request.nextUrl.searchParams.has("token")
    ) {
        const url = request.nextUrl.clone();
        url.pathname = ORDER_VERIFICATION_ROUTE;
        const values = url.searchParams.getAll("token");
        const token = verificationTokenSchema.safeParse(
            values.length === 1 ? values[0] : undefined
        );
        url.search = "";
        const requestId = crypto.randomUUID();
        if (token.success) url.searchParams.set("request", requestId);
        const response = NextResponse.redirect(url, 303);
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        if (token.success)
            response.cookies.set(verificationCookieName(requestId), token.data, {
                httpOnly: true,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production",
                path: ORDER_VERIFICATION_ROUTE,
                maxAge: 1800,
            });
        return response;
    }
    if (pathname === "/orders/verify") {
        const url = request.nextUrl.clone();
        url.pathname = ORDER_VERIFICATION_ROUTE;
        return NextResponse.redirect(url, 307);
    }
    if (pathname.startsWith("/eventos/")) {
        const headers = new Headers(request.headers);
        headers.delete(EVENT_RETURN_PATH_HEADER);
        const next = eventReturnPath(pathname);
        if (next) headers.set(EVENT_RETURN_PATH_HEADER, next);
        return NextResponse.next({ request: { headers } });
    }
    const session = readSession(request);

    if (GUEST_ROUTES.has(pathname)) {
        if (session && (request.headers.has("next-router-prefetch") ||
            request.headers.get("purpose") === "prefetch")) {
            return NextResponse.next({ headers: { "Cache-Control": "private, no-store" } });
        }
        // Un JWT revocado puede seguir teniendo claims y expiración válidos.
        // Verificarlo evita el bucle dashboard -> login -> dashboard.
        if (session) {
            try {
                await accountApi.loginMethods(request.cookies.get(SESSION_COOKIE_NAME)!.value);
            } catch (error) {
                const response = NextResponse.next();
                if (error instanceof BackendApiError && error.status === 401)
                    response.cookies.set(SESSION_COOKIE_NAME, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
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

    if (pathname.startsWith("/cuenta/") && !session) {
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
        "/restablecer-contrasena",
        "/verificar-correo",
        "/reset-password",
        "/verify-email",
        "/mockServiceWorker.js",
        "/cuenta/:path*",
        "/organizador/:path*",
        "/eventos/:path*",
        "/pedidos/verificar",
        "/orders/verify",
    ],
};
