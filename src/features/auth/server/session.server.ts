import "server-only";

import { cookies } from "next/headers";

import {
    LEGACY_SESSION_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    SESSION_COOKIE_OPTIONS,
} from "@/features/auth/constants/auth-cookies";
import { isSessionExpired, readSessionClaims } from "@/features/auth/lib/session-claims";
import type { AuthSession } from "@/features/auth/types/auth.types";

export async function createSession(accessToken: string) {
    // El token acaba de llegar directamente de Spring. Los claims se decodifican
    // únicamente para validar su estructura y sincronizar la expiración de la cookie.
    // La autorización real siempre corresponde al backend.
    const claims = readSessionClaims(accessToken);
    const cookieStore = await cookies();

    cookieStore.set(SESSION_COOKIE_NAME, accessToken, {
        ...SESSION_COOKIE_OPTIONS,
        expires: new Date(claims.expiresAt * 1000),
        priority: "high",
    });

    if (
        SESSION_COOKIE_NAME !== LEGACY_SESSION_COOKIE_NAME &&
        cookieStore.has(LEGACY_SESSION_COOKIE_NAME)
    ) {
        cookieStore.delete(LEGACY_SESSION_COOKIE_NAME);
    }

    return claims;
}

export async function getSessionToken() {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export async function getSession(): Promise<AuthSession | null> {
    const accessToken = await getSessionToken();
    if (!accessToken) {
        return null;
    }

    try {
        const claims = readSessionClaims(accessToken);
        if (isSessionExpired(claims)) {
            return null;
        }

        return {
            accessToken,
            ...claims,
        };
    } catch {
        return null;
    }
}

export async function deleteSession() {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
    if (SESSION_COOKIE_NAME !== LEGACY_SESSION_COOKIE_NAME) {
        cookieStore.delete(LEGACY_SESSION_COOKIE_NAME);
    }
    for (const { name } of cookieStore.getAll()) {
        if (name.startsWith("meevent_checkout_") || name === "meevent_event_after_verification") {
            cookieStore.delete(name);
        }
    }
}
