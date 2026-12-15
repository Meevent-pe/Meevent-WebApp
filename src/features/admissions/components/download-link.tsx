"use client";

import { useRef, useState, type ComponentPropsWithoutRef, type MouseEvent } from "react";
import { toast } from "sonner";

function downloadError(response: Response) {
    switch (response.status) {
        case 401: return "Vuelve a iniciar sesión para descargar el archivo.";
        case 403: return "Tu cuenta no tiene acceso a este archivo.";
        case 404: return "El archivo ya no está disponible.";
        case 409: return "El archivo todavía no está listo para descargar.";
        case 429: {
            const seconds = Number(response.headers.get("Retry-After"));
            return seconds > 0
                ? `Espera ${Math.ceil(seconds)} segundos y vuelve a intentarlo.`
                : "Hay demasiadas descargas. Inténtalo en unos momentos.";
        }
        default: return "No pudimos descargar el archivo. Vuelve a intentarlo.";
    }
}

export function DownloadLink({ href, children, ...props }: ComponentPropsWithoutRef<"a"> & { href: string }) {
    const active = useRef(false);
    const [pending, setPending] = useState(false);

    async function download(event: MouseEvent<HTMLAnchorElement>) {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        if (active.current) return;
        active.current = true;
        setPending(true);
        try {
            const response = await fetch(href, { cache: "no-store" });
            if (!response.ok) {
                toast.error(downloadError(response));
                return;
            }
            const disposition = response.headers.get("Content-Disposition");
            const name = disposition?.match(/filename="([^"]+)"/i)?.[1];
            if (!name) throw new Error("Missing file name");
            const url = URL.createObjectURL(await response.blob());
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = name;
            anchor.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            toast.error("No pudimos descargar el archivo. Vuelve a intentarlo.");
        } finally {
            active.current = false;
            setPending(false);
        }
    }

    return <a {...props} href={href} onClick={download} aria-busy={pending} aria-disabled={pending}>
        {children}
    </a>;
}
