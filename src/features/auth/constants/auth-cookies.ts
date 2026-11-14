const production = process.env.NODE_ENV === "production";

export const SESSION_COOKIE_NAME = production ? "__Host-meevent_session" : "meevent_session";
export const LEGACY_SESSION_COOKIE_NAME = "meevent_session";
export const SESSION_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: production,
    sameSite: "lax",
    path: "/",
} as const;
