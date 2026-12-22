"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { JourneyNotice } from "@/shared/components/ui/journey-notice";
import { Spinner } from "@/shared/components/ui/spinner";

type Turnstile = {
    render: (element: HTMLElement, config: Record<string, unknown>) => string;
    remove: (id: string) => void;
};
export type TurnstileAction =
    | "checkout"
    | "complaint"
    | "login"
    | "signup"
    | "forgot_password"
    | "reset_password"
    | "resend_verification";
declare global {
    interface Window {
        turnstile?: Turnstile;
    }
}
export function TurnstileChallenge({
    onToken,
    action = "checkout",
}: {
    onToken: (token: string) => void;
    action?: TurnstileAction;
}) {
    const host = useRef<HTMLDivElement>(null);
    const callback = useRef(onToken);
    useEffect(() => {
        callback.current = onToken;
    }, [onToken]);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");
    const key = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    useEffect(() => {
        if (!loaded || !host.current || !window.turnstile || !key) return;
        const id = window.turnstile.render(host.current, {
            sitekey: key,
            action,
            ...(action !== "complaint"
                ? {
                      appearance: "interaction-only",
                      theme: "light",
                      size: host.current.clientWidth < 300 ? "compact" : "flexible",
                      language: "es",
                  }
                : {}),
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
    }, [loaded, key, action]);
    if (!key)
        return (
            <JourneyNotice tone="error">
                La verificación de seguridad no está disponible en este momento. Vuelve a intentarlo
                más tarde.
            </JourneyNotice>
        );
    return (
        <>
            <Script
                src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
                onReady={() => setLoaded(true)}
                onError={() => setError("No se pudo cargar la verificación de seguridad.")}
            />
            {!loaded && !error && (
                <p role="status" className="flex items-center gap-2 text-sm text-neutral-600">
                    <Spinner aria-hidden="true" /> Cargando verificación de seguridad…
                </p>
            )}
            <div ref={host} className="max-w-full" />
            {error && <JourneyNotice tone="error">{error}</JourneyNotice>}
        </>
    );
}
