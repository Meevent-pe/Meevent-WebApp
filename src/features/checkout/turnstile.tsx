"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Turnstile = {
    render: (element: HTMLElement, config: Record<string, unknown>) => string;
    remove: (id: string) => void;
};
declare global {
    interface Window {
        turnstile?: Turnstile;
    }
}
export function TurnstileChallenge({ onToken }: { onToken: (token: string) => void }) {
    const host = useRef<HTMLDivElement>(null);
    const callback = useRef(onToken);
    callback.current = onToken;
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");
    const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    useEffect(() => {
        if (!loaded || !host.current || !window.turnstile || !key) return;
        const id = window.turnstile.render(host.current, {
            sitekey: key,
            callback: (token: string) => {
                setError("");
                callback.current(token);
            },
            "expired-callback": () => callback.current(""),
            "error-callback": () => {
                callback.current("");
                setError("No se pudo verificar la seguridad. Recarga e intenta nuevamente.");
            },
        });
        return () => {
            window.turnstile?.remove(id);
        };
    }, [loaded, key]);
    if (!key)
        return (
            <p role="alert">
                El registro no está disponible: falta configurar la verificación de seguridad.
            </p>
        );
    return (
        <>
            <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                onReady={() => setLoaded(true)}
                onError={() => setError("No se pudo cargar la verificación de seguridad.")}
            />
            <div ref={host} />
            {error && <p role="alert">{error}</p>}
        </>
    );
}
