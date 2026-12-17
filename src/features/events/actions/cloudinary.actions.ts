"use server";

import { createHash, randomUUID } from "node:crypto";

import { getSession } from "@/features/auth/session.server";
import {
    EVENT_BANNER_ALLOWED_FORMATS,
    EVENT_BANNER_CLOUDINARY_FOLDER,
    eventImageCloudinaryValidation,
    type EventImageFormat,
} from "@/features/events/constants/event-banner.constants";
import type { CloudinarySignatureResult } from "@/features/events/types/cloudinary.types";
import { getCloudinaryEnv } from "@/shared/config/env.server";
import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";

function signCloudinaryParams(params: Record<string, string>, secret: string) {
    const serialized = Object.entries(params)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, value]) => `${key}=${value}`)
        .join("&");

    return createHash("sha256").update(`${serialized}${secret}`).digest("hex");
}

export async function getEventBannerUploadSignatureAction(
    format: EventImageFormat = "banner"
): Promise<CloudinarySignatureResult> {
    if (format !== "banner" && format !== "square") {
        return { success: false, message: "Elige un formato de portada válido." };
    }
    const session = await getSession();
    if (!session) {
        return { success: false, message: "Tu sesión no permite subir banners de eventos." };
    }

    let env;
    try {
        env = getCloudinaryEnv();
    } catch {
        return { success: false, message: "La carga de portadas todavía no está disponible." };
    }
    try {
        await backendRequest("/organizer/banner-uploads/authorize", {
            method: "POST",
            headers: { Authorization: `Bearer ${session.accessToken}` },
        });
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 429) {
            return {
                success: false,
                message: "Alcanzaste el límite de subidas. Inténtalo más tarde.",
            };
        }
        if (error instanceof BackendApiError && [401, 403].includes(error.status)) {
            return { success: false, message: "Tu sesión no permite subir portadas." };
        }
        return {
            success: false,
            message: "La carga de portadas no está disponible. Inténtalo más tarde.",
        };
    }
    const params: Record<string, string> = {
        allowed_formats: EVENT_BANNER_ALLOWED_FORMATS.join(","),
        eval: eventImageCloudinaryValidation(format),
        folder: EVENT_BANNER_CLOUDINARY_FOLDER,
        overwrite: "false",
        tags: "event-banner",
        timestamp: String(Math.floor(Date.now() / 1000)),
        public_id: randomUUID(),
        upload_preset: env.CLOUDINARY_UPLOAD_PRESET,
    };

    return {
        success: true,
        data: {
            cloudName: env.CLOUDINARY_CLOUD_NAME,
            apiKey: env.CLOUDINARY_API_KEY,
            signature: signCloudinaryParams(params, env.CLOUDINARY_API_SECRET),
            uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/image/upload`,
            params,
        },
    };
}
