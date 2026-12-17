import "server-only";

import { BackendApiError, backendDownload } from "@/shared/services/backend-client.server";

export interface Download {
    endpoint: string;
    mime: string;
    filename: string;
}

export async function displayDownload(file: Download, token: string) {
    const privateHeaders = {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
    };
    try {
        const upstream = await backendDownload(file.endpoint, token);
        const actual = upstream.headers.get("content-type")?.split(";")[0];
        if (actual !== file.mime)
            return new Response("La API no devolvió el archivo solicitado.", {
                status: 502,
                headers: privateHeaders,
            });
        return new Response(upstream.body, {
            headers: {
                ...privateHeaders,
                "Content-Type": upstream.headers.get("content-type") ?? file.mime,
                "Content-Disposition": `attachment; filename="${file.filename}"`,
            },
        });
    } catch (error) {
        if (error instanceof BackendApiError && error.status < 500)
            return new Response(error.payload.message, {
                status: error.status,
                headers: {
                    ...privateHeaders,
                    ...(error.status === 429 && error.retryAfterSeconds
                        ? { "Retry-After": String(error.retryAfterSeconds) } : {}),
                },
            });
        return new Response("No se pudo obtener el archivo. Inténtalo otra vez.", {
            status: 502,
            headers: privateHeaders,
        });
    }
}
