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

const verificationResult = { ...authLinkCookie("verify"), name: "meevent_verified_link" };

export async function rememberVerifiedLink(requestId: unknown, next?: string) {
    const id = authLinkIdSchema.parse(requestId);
    await removeAuthLink("verify");
    (await cookies()).set({
        ...verificationResult,
        value: `${id}.${encodeURIComponent(next ?? "")}`,
        maxAge: 300,
    });
}

export async function readVerifiedLink(requestId: unknown) {
    const id = authLinkIdSchema.safeParse(requestId);
    if (!id.success) return;
    const receipt = (await cookies()).get(verificationResult.name)?.value;
    if (!receipt?.startsWith(`${id.data}.`)) return;
    try {
        return { next: decodeURIComponent(receipt.slice(id.data.length + 1)) };
    } catch {
        return;
    }
}
