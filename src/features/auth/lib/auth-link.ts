import { z } from "zod";

export const authLinkIdSchema = z.uuid();

export const authLinkPaths = {
    reset: "/restablecer-contrasena",
    verify: "/verificar-correo",
} as const;

export type AuthLink = keyof typeof authLinkPaths;

export function authLinkCookie(kind: AuthLink) {
    return {
        name: "meevent_auth_link_" + kind,
        path: authLinkPaths[kind],
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
    };
}
