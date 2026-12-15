"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/shared/components/ui/button";
import {
    consentSnapshot, cookieSettingsEvent, parseConsent, storeConsent, subscribeToConsent, type Consent,
} from "./consent";
import { AnalyticsScripts, hasClarity, hasGoogle, hasOptionalAnalytics, removeAnalyticsCookies } from "./analytics-scripts";

const denied: Consent = { analytics: false, replay: false };
const allAvailable: Consent = { analytics: hasGoogle, replay: hasClarity };
const serverSnapshot = () => null;

export function CookieSettingsButton({ className }: { className?: string }) {
    if (!hasOptionalAnalytics) return null;

    return (
        <button type="button" className={className}
            onClick={() => window.dispatchEvent(new Event(cookieSettingsEvent))}>
            Preferencias de cookies
        </button>
    );
}

export function CookieConsent() {
    return hasOptionalAnalytics ? <ActiveCookieConsent /> : null;
}

function ActiveCookieConsent() {
    const pathname = usePathname();
    const snapshot = useSyncExternalStore(subscribeToConsent, consentSnapshot, serverSnapshot);
    const [draft, setDraft] = useState<Consent | null>(null);
    const consent = snapshot === null ? null : parseConsent(snapshot);

    useEffect(() => {
        const open = () => setDraft(parseConsent(consentSnapshot()) ?? denied);
        window.addEventListener(cookieSettingsEvent, open);
        return () => window.removeEventListener(cookieSettingsEvent, open);
    }, []);

    function save(next: Consent) {
        storeConsent({ analytics: hasGoogle && next.analytics, replay: hasClarity && next.replay });
        setDraft(null);
    }

    return (
        <>
            <Suspense fallback={null}><AnalyticsScripts consent={consent ?? denied} /></Suspense>
            {snapshot !== null && !consent && !draft && !pathname.startsWith("/pago/") && (
                <section aria-label="Preferencias de cookies"
                    className="fixed inset-x-3 bottom-3 z-[49] mx-auto max-w-4xl rounded-xl border border-rose-100 bg-white p-4 shadow-lg sm:bottom-5 sm:flex sm:items-center sm:justify-between sm:gap-5">
                    <div className="max-w-lg">
                        <h2 className="font-semibold">Tu privacidad en Meevent</h2>
                        <p className="mt-1 text-sm leading-relaxed text-neutral-700">
                            Las cookies necesarias permiten iniciar sesión y reservar. Tú decides si
                            permites las opciones de medición disponibles.
                        </p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2 sm:mt-0">
                        <Button variant="outline" onClick={() => save(denied)}>Solo necesarias</Button>
                        <Button variant="ghost" onClick={() => setDraft(denied)}>Configurar</Button>
                        <Button onClick={() => save(allAvailable)}>Aceptar todas</Button>
                    </div>
                </section>
            )}
            <Dialog.Root open={draft !== null} onOpenChange={(open) => { if (!open) setDraft(null); }}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
                    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border bg-white p-5 shadow-xl">
                    <div className="space-y-1">
                        <Dialog.Title className="text-lg font-semibold">Preferencias de cookies</Dialog.Title>
                        <Dialog.Description className="text-sm text-neutral-600">Puedes cambiar tu elección en cualquier momento desde el pie de página.</Dialog.Description>
                    </div>
                    <div className="grid gap-3">
                        <p className="rounded-md bg-neutral-50 p-3 text-sm"><strong>Necesarias</strong><br />
                            Mantienen la sesión y la reserva. Siempre activas.</p>
                        {hasGoogle && <label className="flex items-start gap-3 rounded-md border p-3 text-sm">
                            <input type="checkbox" className="mt-1 size-4" checked={draft?.analytics ?? false}
                                onChange={(e) => setDraft({ ...(draft ?? denied), analytics: e.target.checked })} />
                            <span><strong>Medición con Google Analytics</strong><br />Ayuda a saber qué recorridos funcionan y dónde se interrumpen.</span>
                        </label>}
                        {hasClarity && <label className="flex items-start gap-3 rounded-md border p-3 text-sm">
                            <input type="checkbox" className="mt-1 size-4" checked={draft?.replay ?? false}
                                onChange={(e) => setDraft({ ...(draft ?? denied), replay: e.target.checked })} />
                            <span><strong>Experiencia con Microsoft Clarity</strong><br />Graba interacciones en la portada para detectar problemas de uso.</span>
                        </label>}
                        <Link href="/politica-de-cookies" className="text-meevent-ink text-sm underline" onClick={() => setDraft(null)}>
                            Política de cookies
                        </Link>
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="outline" onClick={() => { removeAnalyticsCookies(); save(denied); }}>Solo necesarias</Button>
                        <Button onClick={() => save(draft ?? denied)}>Guardar preferencias</Button>
                    </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </>
    );
}
