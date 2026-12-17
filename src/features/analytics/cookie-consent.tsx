"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChartNoAxesColumnIncreasing, Cookie, MousePointer2, ShieldCheck, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { Suspense, useEffect, useId, useState, useSyncExternalStore, type ComponentType } from "react";
import { Button } from "@/shared/components/ui/button";
import {
    acknowledgeNecessaryNotice, consentSnapshot, cookieSettingsEvent, necessaryNoticeSnapshot,
    parseConsent, storeConsent, subscribeToConsent, type Consent,
} from "./consent";
import { AnalyticsScripts, hasClarity, hasGoogle, hasOptionalAnalytics, removeAnalyticsCookies } from "./analytics-scripts";

const denied: Consent = { analytics: false, replay: false };
const allAvailable: Consent = { analytics: hasGoogle, replay: hasClarity };
const serverSnapshot = () => null;
const categoryIcon = "grid size-9 shrink-0 place-items-center rounded-md bg-[#efe9ed] text-meevent-ink";

function CookieOption({ icon: Icon, title, description, checked, onChange }: {
    icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
    title: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    const descriptionId = useId();

    return (
        <label className="flex cursor-pointer items-start gap-3 py-3.5 sm:items-center">
            <span className={categoryIcon}><Icon className="size-4" aria-hidden /></span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#291820]">{title}</span>
                <span id={descriptionId} className="mt-1 block text-sm leading-relaxed text-[#655961]">{description}</span>
            </span>
            <span className="relative mt-1 shrink-0 sm:mt-0">
                <input
                    type="checkbox"
                    role="switch"
                    aria-label={title}
                    aria-describedby={descriptionId}
                    checked={checked}
                    onChange={(event) => onChange(event.target.checked)}
                    className="peer sr-only"
                />
                <span aria-hidden className="block h-6 w-11 rounded-full border border-[#a99da5] bg-[#ded7dc] transition-colors peer-checked:border-meevent-ink peer-checked:bg-meevent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-meevent-ink peer-focus-visible:ring-offset-2" />
                <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-5 motion-reduce:transition-none" />
            </span>
        </label>
    );
}

export function CookieSettingsButton({ className }: { className?: string }) {
    return (
        <button type="button" className={className}
            onClick={() => window.dispatchEvent(new Event(cookieSettingsEvent))}>
            Preferencias de cookies
        </button>
    );
}

export function CookieConsent() {
    const pathname = usePathname();
    const snapshot = useSyncExternalStore(subscribeToConsent, consentSnapshot, serverSnapshot);
    const noticeAcknowledged = useSyncExternalStore(subscribeToConsent, necessaryNoticeSnapshot, serverSnapshot);
    const [draft, setDraft] = useState<Consent | null>(null);
    const consent = snapshot === null ? null : parseConsent(snapshot);
    const showNotice = snapshot !== null && !draft && !pathname.startsWith("/pago/") &&
        (hasOptionalAnalytics ? !consent : !noticeAcknowledged);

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
            {hasOptionalAnalytics && (
                <Suspense fallback={null}><AnalyticsScripts consent={consent ?? denied} /></Suspense>
            )}
            {showNotice && (
                <section aria-label="Preferencias de cookies"
                    className="fixed inset-x-0 bottom-0 z-[49] border-t border-[#d8cdd4] bg-[#eeeaed] pb-[env(safe-area-inset-bottom)] text-[#291820] shadow-[0_-8px_28px_rgba(41,24,32,0.10)]">
                    <div className="mx-auto flex max-w-[86rem] flex-col gap-3 px-4 py-3.5 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-6 md:py-4 lg:px-8">
                        <div className="flex min-w-0 items-start gap-3 sm:items-center">
                            <span className="grid size-10 shrink-0 place-items-center rounded-md border border-[#e6d8df] bg-[#fcf5f8] text-meevent-ink sm:size-11">
                                <Cookie className="size-5" aria-hidden />
                            </span>
                            <div className="max-w-2xl">
                                <h2 className="text-base font-semibold tracking-tight sm:text-lg">Tu privacidad en Meevent</h2>
                                <p className="mt-0.5 text-sm leading-snug text-[#60565d] sm:leading-relaxed">
                                    {hasOptionalAnalytics
                                        ? "Las cookies necesarias mantienen tu sesión. Las opcionales miden el uso del sitio."
                                        : "Solo usamos cookies necesarias para mantener tu sesión y tus reservas."}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0 md:items-center">
                            {hasOptionalAnalytics ? (
                                <>
                                    <Button variant="ghost" className="col-span-2 h-9 justify-start px-2 text-meevent-ink md:justify-center md:px-3"
                                        onClick={() => setDraft(denied)}>Configurar</Button>
                                    <Button variant="outline" className="h-11 bg-white px-3" onClick={() => save(denied)}>Solo necesarias</Button>
                                    <Button className="h-11 bg-meevent-ink px-3 hover:bg-meevent-ink/90" onClick={() => save(allAvailable)}>Aceptar todas</Button>
                                </>
                            ) : (
                                <>
                                    <Button variant="outline" className="h-11 bg-white px-3" onClick={() => setDraft(denied)}>Ver preferencias</Button>
                                    <Button className="h-11 bg-meevent-ink px-3 hover:bg-meevent-ink/90" onClick={acknowledgeNecessaryNotice}>Entendido</Button>
                                </>
                            )}
                        </div>
                    </div>
                </section>
            )}
            <Dialog.Root open={draft !== null} onOpenChange={(open) => { if (!open) setDraft(null); }}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-[#291820]/55 backdrop-blur-[2px] data-[state=closed]:pointer-events-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:duration-200 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=closed]:duration-150" />
                    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-lg border border-[#e4dbe0] bg-[#faf7f9] text-[#291820] shadow-2xl data-[state=closed]:pointer-events-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:zoom-in-95 motion-safe:data-[state=open]:duration-200 motion-safe:data-[state=closed]:animate-out motion-safe:data-[state=closed]:fade-out-0 motion-safe:data-[state=closed]:zoom-out-95 motion-safe:data-[state=closed]:duration-150 sm:max-h-[calc(100dvh-3rem)]">
                        <header className="border-b border-[#e9dfe5] px-4 py-4 sm:px-7 sm:py-5">
                            <div className="flex items-center gap-2.5">
                                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#f1e2e9] text-meevent-ink sm:size-10">
                                    <Cookie className="size-4 sm:size-5" aria-hidden />
                                </span>
                                <Dialog.Title className="min-w-0 flex-1 text-[clamp(0.875rem,4.45vw,1.125rem)] font-semibold tracking-tight whitespace-nowrap sm:text-2xl">Preferencias de cookies</Dialog.Title>
                                <Dialog.Close asChild>
                                    <Button variant="ghost" aria-label="Cerrar preferencias" className="size-9 shrink-0 p-0 text-[#60565d] sm:size-11">
                                        <X className="size-5" aria-hidden />
                                    </Button>
                                </Dialog.Close>
                            </div>
                            <Dialog.Description className="mt-1 pl-[2.625rem] text-sm leading-relaxed text-[#60565d] sm:pl-[3.125rem]">
                                {hasOptionalAnalytics
                                    ? "Puedes cambiar tu elección desde el pie de página."
                                    : "Meevent usa solo cookies necesarias."}
                            </Dialog.Description>
                        </header>
                        <div className="divide-y divide-[#e9dfe5] px-4 sm:px-7">
                            <div className="flex items-start gap-3 py-3.5 sm:items-center">
                                <span className={categoryIcon}><ShieldCheck className="size-4" aria-hidden /></span>
                                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
                                    <p className="text-sm font-semibold">Necesarias</p>
                                    <span className="text-xs font-medium text-[#655961]">Siempre activas</span>
                                    <p className="basis-full text-sm leading-relaxed text-[#655961]">Mantienen tu sesión y tus reservas.</p>
                                </div>
                            </div>
                            {hasGoogle && (
                                <CookieOption icon={ChartNoAxesColumnIncreasing} title="Medición del sitio"
                                    description="Mide las visitas y los pasos de compra."
                                    checked={draft?.analytics ?? consent?.analytics ?? false}
                                    onChange={(analytics) => setDraft({ ...(draft ?? denied), analytics })} />
                            )}
                            {hasClarity && (
                                <CookieOption icon={MousePointer2} title="Experiencia de navegación"
                                    description="Registra interacciones en la portada."
                                    checked={draft?.replay ?? consent?.replay ?? false}
                                    onChange={(replay) => setDraft({ ...(draft ?? denied), replay })} />
                            )}
                        </div>
                        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9dfe5] bg-[#efe9ee] px-4 py-3 sm:px-7">
                            <Link href="/politica-de-cookies" className="inline-flex w-fit items-center gap-1.5 rounded text-sm font-medium text-meevent-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                                onClick={() => setDraft(null)}>
                                Política de cookies <ArrowUpRight className="size-3.5" aria-hidden />
                            </Link>
                            <div className={hasOptionalAnalytics ? "grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-2 sm:flex sm:w-auto" : "ml-auto"}>
                                {hasOptionalAnalytics ? (
                                    <>
                                        <Button variant="outline" className="h-11 bg-white px-2 text-xs whitespace-normal sm:px-3 sm:text-sm" onClick={() => { removeAnalyticsCookies(); save(denied); }}>Solo necesarias</Button>
                                        <Button className="h-11 bg-meevent-ink px-2 text-xs whitespace-normal hover:bg-meevent-ink/90 sm:px-3 sm:text-sm" onClick={() => save(draft ?? denied)}>Guardar preferencias</Button>
                                    </>
                                ) : (
                                    <Dialog.Close asChild>
                                        <Button className="h-11 bg-meevent-ink hover:bg-meevent-ink/90" onClick={acknowledgeNecessaryNotice}>Entendido</Button>
                                    </Dialog.Close>
                                )}
                            </div>
                        </footer>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </>
    );
}
