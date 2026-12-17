import { getEventBannerUploadSignatureAction } from "@/features/events/actions/cloudinary.actions";
import {
    EVENT_BANNER_ALLOWED_FORMATS,
    EVENT_BANNER_CLOUDINARY_DIMENSIONS_ERROR,
    EVENT_BANNER_CLOUDINARY_TOO_LARGE_ERROR,
    EVENT_BANNER_MAX_BYTES,
    EVENT_BANNER_MAX_DIMENSION,
    EVENT_IMAGE_FORMATS,
    type EventImageFormat,
} from "@/features/events/constants/event-banner.constants";
import { cloudinaryUploadResponseSchema } from "@/features/events/schemas/event-api.schemas";
import type { UploadedEventBanner } from "@/features/events/types/cloudinary.types";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";

interface CloudinaryErrorPayload {
    error?: { message?: string };
}

export async function uploadEventBanner(
    file: File,
    format: EventImageFormat = "banner"
): Promise<UploadedEventBanner> {
    const { minWidth, minHeight, minSize } = EVENT_IMAGE_FORMATS[format];
    if (file.size === 0 || file.size > EVENT_BANNER_MAX_BYTES) {
        throw new Error("Selecciona una imagen de hasta 5 MB.");
    }
    const signatureResult = await getEventBannerUploadSignatureAction(format);
    if (!signatureResult.success) {
        throw new Error(signatureResult.message);
    }

    const { uploadUrl, apiKey, signature, params } = signatureResult.data;
    const formData = new FormData();
    formData.set("file", file);
    formData.set("api_key", apiKey);
    formData.set("signature", signature);
    Object.entries(params).forEach(([key, value]) => formData.set(key, value));

    const response = await fetch(uploadUrl, {
        method: "POST",
        body: formData,
        signal: AbortSignal.timeout(45_000),
    });

    const payload: unknown = await response.json();
    if (!response.ok) {
        const cloudinaryError = payload as CloudinaryErrorPayload;
        const message = cloudinaryError.error?.message;

        if (message?.includes(EVENT_BANNER_CLOUDINARY_TOO_LARGE_ERROR)) {
            throw new Error("La imagen supera el máximo permitido de 5 MB.");
        }
        if (message?.includes(EVENT_BANNER_CLOUDINARY_DIMENSIONS_ERROR)) {
            throw new Error(`Comprueba el recorte de ${minSize} y el máximo de 6000 px por lado.`);
        }

        throw new Error(
            "No se pudo procesar la portada. Comprueba el formato y vuelve a intentarlo."
        );
    }

    const parsed = cloudinaryUploadResponseSchema.safeParse(payload);
    if (!parsed.success) {
        throw new Error("Cloudinary devolvió una respuesta de imagen inválida.");
    }

    const uploaded = parsed.data;
    const secureUrl = trustedCloudinaryImage(uploaded.secure_url);
    if (!secureUrl) throw new Error("La portada no pertenece al espacio de imágenes de Meevent.");
    if (!EVENT_BANNER_ALLOWED_FORMATS.includes(uploaded.format as never)) {
        throw new Error("Cloudinary recibió un formato de imagen no permitido.");
    }
    if (uploaded.bytes > EVENT_BANNER_MAX_BYTES) {
        throw new Error("La imagen procesada por Cloudinary supera los 5 MB.");
    }
    if (
        uploaded.width < minWidth ||
        uploaded.height < minHeight ||
        (format === "square" && uploaded.width !== uploaded.height)
    ) {
        throw new Error("La imagen procesada no cumple las dimensiones mínimas.");
    }
    if (
        uploaded.width > EVENT_BANNER_MAX_DIMENSION ||
        uploaded.height > EVENT_BANNER_MAX_DIMENSION
    ) {
        throw new Error("La imagen procesada supera las dimensiones máximas.");
    }

    return {
        secureUrl,
        publicId: uploaded.public_id,
        width: uploaded.width,
        height: uploaded.height,
        bytes: uploaded.bytes,
        format: uploaded.format,
    };
}
