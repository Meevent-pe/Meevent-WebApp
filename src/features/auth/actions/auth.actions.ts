"use server";

import {
    forgotPasswordSchema,
    googleLoginSchema,
    googleRegisterSchema,
    loginSchema,
    registerSchema,
    resetPasswordSchema,
    verifyEmailSchema,
} from "@/features/auth/schemas/auth.schemas";
import {
    toForgotPasswordRequestDto,
    toGoogleLoginRequestDto,
    toLoginRequestDto,
    toRegisterRequestDto,
    toResetPasswordRequestDto,
} from "@/features/auth/mappers/auth-request.mapper";
import { mapAuthError } from "@/features/auth/mappers/auth-error.mapper";
import { authApi } from "@/features/auth/server/auth-api.server";
import { createSession, deleteSession, getSession } from "@/features/auth/server/session.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { getAuthenticatedHome } from "@/features/auth/lib/auth-navigation";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import type { ActionResult } from "@/shared/types/action-result.types";

export async function loginAction(input: unknown): Promise<ActionResult> {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.login(toLoginRequestDto(parsed.data));
        const session = await createSession(response.accessToken);

        return {
            success: true,
            message: "Sesión iniciada correctamente.",
            redirectTo: getAuthenticatedHome(session.role),
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo iniciar sesión.");
    }
}

export async function registerAction(input: unknown): Promise<ActionResult> {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.register(
            toRegisterRequestDto(parsed.data),
            parsed.data.accountType === "ORGANIZER"
                ? {
                      accepted_organizer_legal: parsed.data.acceptedOrganizerLegal,
                      organizer_legal_version: parsed.data.organizerLegalVersion,
                  }
                : undefined
        );
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo crear la cuenta.");
    }
}

export async function verifyEmailAction(input: unknown): Promise<ActionResult> {
    const parsed = verifyEmailSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.verifyEmail(parsed.data.token);
        const session = await createSession(response.accessToken);
        return {
            success: true,
            message: "Tu correo fue verificado correctamente.",
            redirectTo: getAuthenticatedHome(session.role),
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo verificar el correo.");
    }
}

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.forgotPassword(toForgotPasswordRequestDto(parsed.data));
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo procesar la solicitud.");
    }
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
    const parsed = resetPasswordSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.resetPassword(toResetPasswordRequestDto(parsed.data));
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo restablecer la contraseña.");
    }
}

export async function googleLoginAction(input: unknown): Promise<ActionResult> {
    const parsed = googleLoginSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.googleLogin(toGoogleLoginRequestDto(parsed.data));
        const session = await createSession(response.accessToken);
        return {
            success: true,
            message: "Sesión iniciada con Google.",
            redirectTo: getAuthenticatedHome(session.role),
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo iniciar sesión con Google.");
    }
}

export async function googleRegisterAction(input: unknown): Promise<ActionResult> {
    const parsed = googleRegisterSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    try {
        const data = parsed.data;
        const response = await authApi.googleRegister(
            {
                id_token: data.credential,
                accepted_legal: data.acceptedLegal,
                legal_version: data.legalVersion,
            },
            data.accountType === "ORGANIZER"
                ? {
                      accepted_organizer_legal: data.acceptedOrganizerLegal,
                      organizer_legal_version: data.organizerLegalVersion,
                  }
                : undefined
        );
        const session = await createSession(response.accessToken);
        return {
            success: true,
            message: "Cuenta creada.",
            redirectTo: getAuthenticatedHome(session.role),
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo registrar la cuenta con Google.");
    }
}

export async function resendVerificationAction(input: unknown): Promise<ActionResult> {
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    try {
        return { success: true, message: await authApi.resendVerification(parsed.data.email) };
    } catch (error) {
        return mapAuthError(error, "No se pudo solicitar el reenvío.");
    }
}

export async function logoutAction(all = false): Promise<ActionResult> {
    const session = await getSession();
    try {
        if (session) await authApi.logout(session.accessToken, all);
    } catch (error) {
        if (!(error instanceof BackendApiError && error.status === 401))
            return mapAuthError(
                error,
                "No se pudo cerrar la sesión en el servidor. Intenta nuevamente."
            );
    }
    await deleteSession();
    return { success: true, message: "Sesión cerrada.", redirectTo: "/iniciar-sesion" };
}
