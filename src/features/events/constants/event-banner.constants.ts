export const EVENT_BANNER_MAX_BYTES = 5 * 1024 * 1024;
export const EVENT_BANNER_MIN_WIDTH = 1200;
export const EVENT_BANNER_MIN_HEIGHT = 600;
export const EVENT_BANNER_MIN_SIZE_LABEL = `${EVENT_BANNER_MIN_WIDTH} × ${EVENT_BANNER_MIN_HEIGHT} px`;
export const EVENT_BANNER_ASPECT_RATIO = 2;
export const EVENT_BANNER_MAX_DIMENSION = 6000;
export const EVENT_BANNER_MIN_ASPECT_RATIO = 3 / 2;
export const EVENT_BANNER_MAX_ASPECT_RATIO = EVENT_BANNER_ASPECT_RATIO;

export const EVENT_BANNER_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const EVENT_BANNER_ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp"] as const;
export const EVENT_BANNER_CLOUDINARY_FOLDER = "meevent/events/banners";
export const EVENT_BANNER_CLOUDINARY_TOO_LARGE_ERROR = "4135242880";
export const EVENT_BANNER_CLOUDINARY_DIMENSIONS_ERROR = "4221200600";
export const EVENT_IMAGE_FORMATS = {
    banner: {
        aspect: EVENT_BANNER_ASPECT_RATIO,
        minWidth: EVENT_BANNER_MIN_WIDTH,
        minHeight: EVENT_BANNER_MIN_HEIGHT,
        minSize: EVENT_BANNER_MIN_SIZE_LABEL,
    },
    square: { aspect: 1, minWidth: 800, minHeight: 800, minSize: "800 × 800 px" },
} as const;

export type EventImageFormat = keyof typeof EVENT_IMAGE_FORMATS;

export function eventImageCloudinaryValidation(format: EventImageFormat) {
    const { minWidth, minHeight } = EVENT_IMAGE_FORMATS[format];
    const square = format === "square" ? "||resource_info.width!==resource_info.height" : "";
    return (
        `if(resource_info.bytes>${EVENT_BANNER_MAX_BYTES})` +
        `{throw new Error(${EVENT_BANNER_CLOUDINARY_TOO_LARGE_ERROR});}` +
        `if(resource_info.width<${minWidth}||resource_info.height<${minHeight}||` +
        `resource_info.width>${EVENT_BANNER_MAX_DIMENSION}||resource_info.height>${EVENT_BANNER_MAX_DIMENSION}${square})` +
        `{throw new Error(${EVENT_BANNER_CLOUDINARY_DIMENSIONS_ERROR});}`
    );
}
