import "server-only";

import { cookies } from "next/headers";
import { authLinkCookie, authLinkIdSchema, type AuthLink } from "@/features/auth/lib/auth-link";

export async function getAuthLinkToken(kind: AuthLink, requestId: unknown) {
    const id = authLinkIdSchema.safeParse(requestId);
    if (!id.success) return undefined;

    const value = (await cookies()).get(authLinkCookie(kind).name)?.value;
    const [storedId, token] = value?.split(".") ?? [];
    return storedId === id.data ? token : undefined;
}

export async function removeAuthLink(kind: AuthLink) {
    const cookie = authLinkCookie(kind);
    (await cookies()).set({ ...cookie, value: "", maxAge: 0 });
}
