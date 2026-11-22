"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSession } from "@/features/auth/session.server";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { organizerDiscoveryApi } from "./catalog-api.server";
import { visibilitySchema } from "./contracts";

const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

async function change(eventId: number, submit: (token: string, id: number) => Promise<unknown>) {
    const event = id.safeParse(eventId);
    const session = await getSession();
    if (!session) return { error: "Vuelve a iniciar sesión para continuar." };
    if (!event.success || session.role !== "ORGANIZER")
        return { error: "No tienes acceso a esta operación." };

    try {
        await submit(session.accessToken, event.data);
        revalidatePath(`/organizador/eventos/${event.data}`);
        revalidatePath(`/organizador/eventos/${event.data}/invitaciones`);
        return {};
    } catch (error) {
        if (error instanceof BackendApiError && error.status < 500)
            return { error: error.payload.message, retryAfterSeconds: error.retryAfterSeconds };
        return { error: "No pudimos confirmar el cambio. Vuelve a intentarlo." };
    }
}

export async function setEventVisibility(eventId: number, value: unknown) {
    const mode = visibilitySchema.safeParse(value);
    if (!mode.success) return { error: "Elige una modalidad de visibilidad." };
    return change(eventId, (token, event) =>
        organizerDiscoveryApi.setVisibility(token, event, mode.data)
    );
}

export async function inviteToEvent(eventId: number, value: unknown) {
    const email = z.string().trim().max(150).pipe(z.email()).safeParse(value);
    if (!email.success) return { error: "Ingresa un correo válido." };
    return change(eventId, (token, event) =>
        organizerDiscoveryApi.invite(token, event, email.data)
    );
}

export async function revokeEventInvitation(eventId: number, invitationId: number) {
    const invitation = id.safeParse(invitationId);
    if (!invitation.success) return { error: "No pudimos identificar la invitación." };
    return change(eventId, (token, event) =>
        organizerDiscoveryApi.revoke(token, event, invitation.data)
    );
}
