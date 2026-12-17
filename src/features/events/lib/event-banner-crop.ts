import type { Area } from "react-easy-crop";

import {
    EVENT_BANNER_ASPECT_RATIO,
    EVENT_BANNER_MAX_BYTES,
    EVENT_BANNER_MIN_SIZE_LABEL,
    EVENT_BANNER_MIN_WIDTH,
} from "@/features/events/constants/event-banner.constants";
import { validateEventBannerFile } from "./event-banner-validation";

export const bannerCropAspect = EVENT_BANNER_ASPECT_RATIO;
const preferredWidth = 1600;

export function bannerOutputWidth({ width, height }: Area) {
    const availableWidth = Math.min(width, height * bannerCropAspect, preferredWidth);
    return Math.floor(availableWidth / bannerCropAspect) * bannerCropAspect;
}

export function drawBannerCrop(
    canvas: HTMLCanvasElement,
    image: HTMLImageElement,
    area: Area,
    rotation: number
) {
    const context = canvas.getContext("2d");
    if (!context) return null;

    const { naturalWidth, naturalHeight } = image;
    const sideways = rotation % 180 !== 0;
    const rotatedWidth = sideways ? naturalHeight : naturalWidth;
    const rotatedHeight = sideways ? naturalWidth : naturalHeight;

    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.scale(canvas.width / area.width, canvas.height / area.height);
    context.translate(rotatedWidth / 2 - area.x, rotatedHeight / 2 - area.y);
    context.rotate((rotation * Math.PI) / 180);
    context.drawImage(image, -naturalWidth / 2, -naturalHeight / 2);
    context.resetTransform();
    return context;
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function exportBannerCrop(
    image: HTMLImageElement,
    area: Area,
    rotation: number,
    sourceName: string
) {
    const width = bannerOutputWidth(area);
    if (width < EVENT_BANNER_MIN_WIDTH) {
        throw new Error(`El recorte debe medir al menos ${EVENT_BANNER_MIN_SIZE_LABEL}.`);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = width / bannerCropAspect;
    const context = drawBannerCrop(canvas, image, area, rotation);
    if (!context) throw new Error("No se pudo preparar el recorte.");

    let blob = await encode(canvas, "image/webp", 0.92);
    if (!blob || blob.size > EVENT_BANNER_MAX_BYTES) {
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        blob = await encode(canvas, "image/jpeg", 0.88);
    }
    if (!blob) throw new Error("No se pudo generar el archivo del banner.");

    const extension =
        blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
    const file = new File([blob], sourceName.replace(/\.[^.]+$/, "") + "-banner." + extension, {
        type: blob.type,
    });
    await validateEventBannerFile(file);
    return file;
}
