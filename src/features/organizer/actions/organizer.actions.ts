"use server";

import { getSession } from "@/features/auth/session.server";
import { createSession } from "@/features/auth/server/session.server";
import { revalidatePath } from "next/cache";
import { mapOrganizerError } from "@/features/organizer/mappers/organizer-error.mapper";
import { toOnboardOrganizerRequestDto } from "@/features/organizer/mappers/organizer-request.mapper";
import {
    organizerOnboardingSchema,
    organizerProfileSchema,
} from "@/features/organizer/schemas/organizer.schemas";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import type { ActionResult } from "@/shared/types/action-result.types";

export async function revealOrganizerPayoutAccount() {
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER") return null;
    const response = await organizerApi.payoutAccount(session.accessToken, true).catch(() => null);
    return response?.account ?? null;
}

export async function onboardOrganizerAction(input: unknown): Promise<ActionResult> {
    const parsed = organizerOnboardingSchema.safeParse(input);
    if (!parsed.success) {
        return mapZodValidationError(parsed.error);
    }

    const session = await getSession();
    if (!session) {
        return {
            success: false,
            message: "Tu sesión expiró. Inicia sesión nuevamente.",
        };
    }

    if (session.role !== "ATTENDEE") {
        return {
            success: false,
            message: "Solo una cuenta de asistente puede completar este onboarding.",
        };
    }

    try {
        const response = await organizerApi.onboard(
            toOnboardOrganizerRequestDto(parsed.data),
            session.accessToken
        );
        await createSession(response.accessToken);

        return {
            success: true,
            message: "Tu perfil de organizador fue creado correctamente.",
            redirectTo: "/organizador/resumen",
        };
    } catch (error) {
        return mapOrganizerError(error, "No se pudo crear el perfil de organizador.");
    }
}

export async function updateOrganizerProfileAction(input: unknown): Promise<ActionResult> {
    const parsed = organizerProfileSchema.partial().safeParse(input);
    if (!parsed.success) return mapZodValidationError(parsed.error);
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER")
        return { success: false, message: "Inicia sesión como organizador." };
    try {
        await organizerApi.update(
            { ...parsed.data, ruc: parsed.data.ruc || undefined },
            session.accessToken
        );
        revalidatePath("/organizador", "layout");
        return {
            success: true,
            message: Object.keys(parsed.data).some((field) => field !== "bio")
                ? "Propuesta guardada. Envía tus datos a revisión cuando estén listos."
                : "Descripción actualizada.",
        };
    } catch (error) {
        return mapOrganizerError(error, "No se pudo actualizar el perfil.");
    }
}

export async function submitOrganizerReviewAction(): Promise<ActionResult> {
    const session = await getSession();
    if (!session || session.role !== "ORGANIZER")
        return { success: false, message: "Inicia sesión como organizador." };
    try {
        await organizerApi.submitReview(session.accessToken);
        revalidatePath("/organizador", "layout");
        return {
            success: true,
            message: "Identidad enviada a revisión. Espera la decisión de Meevent.",
        };
    } catch (error) {
        return mapOrganizerError(error, "No se pudo enviar la solicitud.");
    }
}
