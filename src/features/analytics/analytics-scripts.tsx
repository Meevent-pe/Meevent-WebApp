"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { useEffect, useLayoutEffect, useRef } from "react";
import { consentSnapshot, parseConsent, type Consent } from "./consent";

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
        clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
    }
}

const googleId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID ?? "";
const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID ?? "";
const enabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
export const hasGoogle = enabled && /^G-[A-Z0-9]+$/.test(googleId);
export const hasClarity = enabled && /^[a-z0-9]+$/.test(clarityId);
export const hasOptionalAnalytics = hasGoogle || hasClarity;
const adsDenied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
let googleStarted = false;
let clarityStarted = false;

export function removeAnalyticsCookies(
    revoked: Consent = { analytics: true, replay: true }
) {
    if (typeof document === "undefined") return;
    for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=", 1)[0].trim();
        const isGoogle = /^(_ga(?:_|$)|_gid$|_gat(?:_|$))/.test(name);
        const isClarity = /^(_clck|_clsk)$/.test(name);
        if (!(revoked.analytics && isGoogle) && !(revoked.replay && isClarity)) continue;
        const expire = name + "=; Max-Age=0; Path=/";
        document.cookie = expire;
        document.cookie = expire + "; Domain=" + location.hostname;
        if (location.hostname.endsWith(".meevent.com.pe")) {
            document.cookie = expire + "; Domain=meevent.com.pe";
        }
    }
}

type FunnelEvent = "checkout_review" | "reservation_created" | "purchase_confirmed";

export const analyticsReadyEvent = "meevent:analytics-ready";

export function trackFunnel(event: FunnelEvent): boolean {
    if (!hasGoogle || !window.gtag || !parseConsent(consentSnapshot())?.analytics) return false;
    window.gtag("event", event, {
        page_location: location.origin + "/checkout",
        page_referrer: "",
    });
    return true;
}

function reportPage(path: string) {
    window.gtag?.("event", "page_view", {
        page_location: location.origin + path,
        page_referrer: "",
        page_title: path === "/" ? "Catálogo" : "Evento",
    });
}

export function AnalyticsScripts({ consent }: { consent: Consent }) {
    const pathname = usePathname();
    const hasQuery = Boolean(useSearchParams().size);
    const page = pathname === "/" ? "/" : /^\/eventos\/[a-z0-9-]+$/.test(pathname) ? "/eventos" : "";
    const checkout = /^\/eventos\/[a-z0-9-]+\/inscripcion$|^\/pago\//.test(pathname);
    const last = useRef<Consent | null>(null);
    const lastPage = useRef("");

    useLayoutEffect(() => {
        if (hasGoogle) (window as unknown as Record<string, unknown>)["ga-disable-" + googleId] = !page && !checkout;
        if (clarityStarted && (pathname !== "/" || hasQuery)) {
            // Stop the previous document's recorder before showing a different route.
            window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
            window.location.reload();
        }
    }, [pathname, hasQuery, page, checkout]);

    useEffect(() => {
        const analyticsRevoked = Boolean(last.current?.analytics && !consent.analytics);
        const replayRevoked = Boolean(last.current?.replay && !consent.replay);
        if (analyticsRevoked || replayRevoked) {
            if (analyticsRevoked) {
                window.gtag?.("consent", "update", { ...adsDenied, analytics_storage: "denied" });
            }
            if (replayRevoked) {
                window.clarity?.("consentv2", { analytics_Storage: "denied", ad_Storage: "denied" });
            }
            removeAnalyticsCookies({ analytics: analyticsRevoked, replay: replayRevoked });
            if ((analyticsRevoked && googleStarted) || (replayRevoked && clarityStarted)) {
                window.location.reload();
            }
        }
        last.current = consent;
        if (consent.analytics && googleStarted && page && page !== lastPage.current) {
            reportPage(page);
        }
        lastPage.current = page;
    }, [consent, page]);

    useEffect(() => {
        if (!consent.replay || pathname !== "/" || hasQuery) return;
        if (hasClarity && !clarityStarted && !location.search) {
            clarityStarted = true;
            const queue: unknown[][] = [];
            window.clarity = Object.assign((...args: unknown[]) => queue.push(args), { q: queue });
            window.clarity("consentv2", { analytics_Storage: "granted", ad_Storage: "denied" });
            const tag = document.createElement("script");
            tag.async = true;
            tag.src = "https://www.clarity.ms/tag/" + clarityId;
            document.head.append(tag);
        }
        function leaveCatalog(event: MouseEvent) {
            if (!clarityStarted || event.button !== 0 || event.ctrlKey || event.metaKey ||
                event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
            const link = event.target.closest("a[href]");
            if (!(link instanceof HTMLAnchorElement) || link.target || link.origin !== location.origin ||
                (link.pathname === "/" && !link.search)) return;
            event.preventDefault();
            event.stopPropagation();
            location.assign(link.href);
        }
        document.addEventListener("click", leaveCatalog, true);
        return () => document.removeEventListener("click", leaveCatalog, true);
    }, [consent.replay, pathname, hasQuery]);

    return (
        <>
            {hasGoogle && consent.analytics && (page || checkout) && (
                <Script id="meevent-ga4" src={"https://www.googletagmanager.com/gtag/js?id=" + googleId}
                    strategy="lazyOnload" onReady={() => {
                        if (googleStarted || !parseConsent(consentSnapshot())?.analytics) return;
                        googleStarted = true;
                        window.dataLayer ??= [];
                        window.gtag = function () {
                            // The Google tag consumes an Arguments object for each command.
                            // eslint-disable-next-line prefer-rest-params
                            window.dataLayer?.push(arguments);
                        };
                        window.gtag("consent", "default", { ...adsDenied, analytics_storage: "denied" });
                        window.gtag("consent", "update", { ...adsDenied, analytics_storage: "granted" });
                        window.gtag("js", new Date());
                        window.gtag("config", googleId, {
                            send_page_view: false,
                            allow_google_signals: false,
                            allow_ad_personalization_signals: false,
                            page_location: location.origin + (page || "/"),
                            page_referrer: "",
                        });
                        if (page) reportPage(page);
                        window.dispatchEvent(new Event(analyticsReadyEvent));
                    }} />
            )}
        </>
    );
}
