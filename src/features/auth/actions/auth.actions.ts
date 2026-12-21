"use server";
import { cookies } from "next/headers";

import {
    forgotPasswordSchema,
    googleLoginSchema,
    googleRegisterSchema,
    loginSchema,
    registerSchema,
    resetPasswordFormSchema,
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
import { getAuthLinkToken, rememberVerifiedLink, removeAuthLink } from "@/features/auth/server/auth-link.server";
import { authApi } from "@/features/auth/server/auth-api.server";
import { createSession, deleteSession, getSession } from "@/features/auth/server/session.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { eventReturnPath, getAuthenticatedHome } from "@/features/auth/lib/auth-navigation";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import type { ActionResult } from "@/shared/types/action-result.types";

const invalidCaptcha: ActionResult = {
    success: false,
    code: "INVALID_CAPTCHA",
    message: "Completa la verificación de seguridad e intenta nuevamente.",
};

function validCaptchaToken(token: unknown): token is string {
    return typeof token === "string" && token.trim().length > 0 && token.length <= 2048;
}

export async function loginAction(input: unknown, captchaToken: unknown): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.login(toLoginRequestDto(parsed.data), captchaToken);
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

const EVENT_RETURN_COOKIE = "meevent_event_after_verification";

export async function registerAction(
    input: unknown,
    continuation: unknown,
    captchaToken: unknown,
): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.register(
            toRegisterRequestDto(parsed.data),
            captchaToken,
            parsed.data.accountType === "ORGANIZER"
                ? {
                      accepted_organizer_legal: parsed.data.acceptedOrganizerLegal,
                      organizer_legal_version: parsed.data.organizerLegalVersion,
                  }
                : undefined
        );
        const next = eventReturnPath(continuation);
        const store = await cookies();
        if (next) {
            store.set(EVENT_RETURN_COOKIE, next, {
                httpOnly: true, secure: process.env.NODE_ENV === "production",
                sameSite: "lax", path: "/", maxAge: 3600,
            });
        } else if (store.has(EVENT_RETURN_COOKIE)) {
            store.delete(EVENT_RETURN_COOKIE);
        }
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo crear la cuenta.");
    }
}

export async function verifyEmailAction(requestId: unknown): Promise<ActionResult> {
    const parsed = verifyEmailSchema.safeParse({ token: await getAuthLinkToken("verify", requestId) });
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.verifyEmail(parsed.data.token);
        const session = await createSession(response.accessToken);
        const store = await cookies();
        const next = eventReturnPath(store.get(EVENT_RETURN_COOKIE)?.value);
        await rememberVerifiedLink(requestId, next);
        if (store.has(EVENT_RETURN_COOKIE)) store.delete(EVENT_RETURN_COOKIE);
        return {
            success: true,
            message: "Tu correo fue verificado correctamente.",
            redirectTo: next ?? getAuthenticatedHome(session.role),
        };
    } catch (error) {
        return mapAuthError(error, "No se pudo verificar el correo.");
    }
}

export async function forgotPasswordAction(input: unknown, captchaToken: unknown): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.forgotPassword(toForgotPasswordRequestDto(parsed.data), captchaToken);
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo procesar la solicitud.");
    }
}

export async function resetPasswordAction(
    requestId: unknown,
    input: unknown,
    captchaToken: unknown,
): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const form = resetPasswordFormSchema.safeParse(input);
    if (!form.success) return mapZodValidationError(form.error);
    const parsed = resetPasswordSchema.safeParse({
        ...form.data,
        token: await getAuthLinkToken("reset", requestId),
    });
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const message = await authApi.resetPassword(toResetPasswordRequestDto(parsed.data), captchaToken);
        await removeAuthLink("reset");
        return { success: true, message };
    } catch (error) {
        return mapAuthError(error, "No se pudo restablecer la contraseña.");
    }
}

export async function googleLoginAction(input: unknown, captchaToken: unknown): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const parsed = googleLoginSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    try {
        const response = await authApi.googleLogin(toGoogleLoginRequestDto(parsed.data), captchaToken);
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

export async function googleRegisterAction(input: unknown, captchaToken: unknown): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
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
            captchaToken,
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

export async function resendVerificationAction(input: unknown, captchaToken: unknown): Promise<ActionResult> {
    if (!validCaptchaToken(captchaToken)) return invalidCaptcha;
    const parsed = forgotPasswordSchema.safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    try {
        return { success: true, message: await authApi.resendVerification(parsed.data.email, captchaToken) };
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
