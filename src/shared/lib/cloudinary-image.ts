export function trustedCloudinaryImage(value: string | null): string | null {
    if (!value) return null;
    try {
        const url = new URL(value);
        if (
            url.origin === "https://res.cloudinary.com" &&
            !url.username &&
            !url.password &&
            url.pathname.startsWith("/meevent/image/upload/")
        ) {
            return url.href;
        }
    } catch {
        return null;
    }

    return null;
}

export function eventDisplayBanner(value: string | null): string | null {
    // The explicit catalogue fixture reuses bundled artwork in a loopback preview.
    if (
        process.env.MEEVENT_CATALOG_DEMO === "1" &&
        process.env.API_URL === "http://127.0.0.1:38431/api/v1" &&
        value &&
        /^\/events\/event_[1-4]\.png$/.test(value)
    ) {
        return value;
    }
    return trustedCloudinaryImage(value);
}
