import {
    EVENT_BANNER_ALLOWED_MIME_TYPES,
    EVENT_BANNER_MAX_ASPECT_RATIO,
    EVENT_BANNER_MAX_BYTES,
    EVENT_BANNER_MAX_DIMENSION,
    EVENT_BANNER_MIN_ASPECT_RATIO,
    EVENT_IMAGE_FORMATS,
    type EventImageFormat,
} from "@/features/events/constants/event-banner.constants";

export interface EventBannerMetadata {
    width: number;
    height: number;
}

function readImageMetadata(file: File): Promise<EventBannerMetadata> {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            URL.revokeObjectURL(objectUrl);
            resolve({ width: image.naturalWidth, height: image.naturalHeight });
        };
        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error("No se pudo leer la imagen seleccionada."));
        };
        image.src = objectUrl;
    });
}

async function readBannerFile(file: File, source = false): Promise<EventBannerMetadata> {
    if (!EVENT_BANNER_ALLOWED_MIME_TYPES.includes(file.type as never)) {
        throw new Error("El banner debe estar en formato JPEG, PNG o WebP.");
    }

    if (file.size > EVENT_BANNER_MAX_BYTES) {
        throw new Error("El banner no puede pesar más de 5 MB.");
    }

    const metadata = await readImageMetadata(file);
    if (metadata.width < 1 || metadata.height < 1)
        throw new Error("La imagen no tiene dimensiones válidas.");
    if (source && metadata.width * metadata.height > 80_000_000) {
        throw new Error(
            "La imagen es demasiado grande para procesarla de forma segura. Reduce su resolución."
        );
    }
    if (
        !source &&
        (metadata.width > EVENT_BANNER_MAX_DIMENSION ||
            metadata.height > EVENT_BANNER_MAX_DIMENSION)
    ) {
        throw new Error("El banner no puede superar 6000 píxeles por lado.");
    }

    return metadata;
}

export async function validateEventBannerSource(file: File) {
    await readBannerFile(file, true);
}

export async function validateEventBannerFile(
    file: File,
    format: EventImageFormat = "banner"
): Promise<EventBannerMetadata> {
    const { minWidth, minHeight, minSize } = EVENT_IMAGE_FORMATS[format];
    const metadata = await readBannerFile(file);
    if (metadata.width < minWidth || metadata.height < minHeight) {
        throw new Error(`El banner debe medir al menos ${minSize}.`);
    }

    if (format === "square") {
        if (metadata.width !== metadata.height) throw new Error("Usa una imagen cuadrada (1:1).");
        return metadata;
    }
    const aspectRatio = metadata.width / metadata.height;
    if (
        aspectRatio < EVENT_BANNER_MIN_ASPECT_RATIO ||
        aspectRatio > EVENT_BANNER_MAX_ASPECT_RATIO
    ) {
        throw new Error("Usa una imagen horizontal entre 3:2 y 2:1. Recomendamos 2:1.");
    }

    return metadata;
}
