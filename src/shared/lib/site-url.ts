const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL || "https://www.meevent.com.pe";

export const siteOrigin = new URL(configuredOrigin).origin;

export function siteUrl(path: string) {
    return new URL(path, siteOrigin).href;
}
