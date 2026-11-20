"use server";
import { revalidatePath } from "next/cache";
import { getSession, createSession } from "@/features/auth/server/session.server";
import { accountApi } from "@/features/auth/server/account-api.server";
import { accountPasswordSchema, linkGoogleSchema } from "@/features/auth/schemas/account.schemas";
import { mapAuthError } from "@/features/auth/mappers/auth-error.mapper";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import type { ActionResult } from "@/shared/types/action-result.types";

export async function accountPasswordAction(input: unknown): Promise<ActionResult> {
    const parsed = accountPasswordSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    const session = await getSession();
    if (!session) return { success: false, message: "Inicia sesión nuevamente." };
    try {
        const { enabledMethods } = await accountApi.loginMethods(session.accessToken);
        const value = parsed.data;
        if (enabledMethods.includes("PASSWORD") ? !value.currentPassword : !value.googleIdToken)
            return {
                success: false,
                message:
                    "Confirma tu identidad con tu contraseña actual o con Google, según los métodos habilitados.",
            };
        const response = await accountApi.password(session.accessToken, {
            new_password: value.newPassword,
            ...(enabledMethods.includes("PASSWORD")
                ? { current_password: value.currentPassword }
                : { google_id_token: value.googleIdToken }),
        });
        await createSession(response.accessToken);
        revalidatePath("/cuenta/ajustes");
        if (session.role === "ORGANIZER") revalidatePath("/organizador/ajustes");
        return {
            success: true,
            message: "Contraseña guardada. Las sesiones anteriores quedaron revocadas.",
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo guardar la contraseña.");
    }
}

export async function linkGoogleAction(input: unknown): Promise<ActionResult> {
    const parsed = linkGoogleSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    const session = await getSession();
    if (!session) return { success: false, message: "Inicia sesión nuevamente." };
    try {
        const response = await accountApi.linkGoogle(session.accessToken, {
            id_token: parsed.data.credential,
            current_password: parsed.data.currentPassword,
        });
        await createSession(response.accessToken);
        revalidatePath("/cuenta/ajustes");
        if (session.role === "ORGANIZER") revalidatePath("/organizador/ajustes");
        return {
            success: true,
            message:
                "Google vinculado. Conservas el acceso con contraseña y se revocaron las sesiones anteriores.",
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo vincular Google.");
    }
}
