"use client";

export const consentKey = "meevent.cookie-preferences.v1";
const necessaryNoticeKey = "meevent.necessary-cookie-notice.v1";
export const consentEvent = "meevent:cookie-preferences";
export const cookieSettingsEvent = "meevent:open-cookie-settings";
export type Consent = { analytics: boolean; replay: boolean };

let memoryPreference = "";
let memoryNoticeAcknowledged = false;

export function necessaryNoticeSnapshot() {
    try {
        return localStorage.getItem(necessaryNoticeKey) === "1" || memoryNoticeAcknowledged;
    } catch {
        return memoryNoticeAcknowledged;
    }
}

export function acknowledgeNecessaryNotice() {
    memoryNoticeAcknowledged = true;
    try {
        localStorage.setItem(necessaryNoticeKey, "1");
    } catch {
        // Maintain the acknowledgement in memory when browser storage is unavailable.
    }
    window.dispatchEvent(new Event(consentEvent));
}

export function consentSnapshot() {
    try {
        return localStorage.getItem(consentKey) ?? memoryPreference;
    } catch {
        return memoryPreference;
    }
}

export function parseConsent(raw: string): Consent | null {
    try {
        const value = JSON.parse(raw);
        if (typeof value?.analytics === "boolean" && typeof value?.replay === "boolean") return value;
    } catch {
        return null;
    }
    return null;
}

export function subscribeToConsent(notify: () => void) {
    window.addEventListener("storage", notify);
    window.addEventListener(consentEvent, notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(consentEvent, notify);
    };
}

export function storeConsent(value: Consent) {
    memoryPreference = JSON.stringify(value);
    try {
        localStorage.setItem(consentKey, memoryPreference);
    } catch {
        // Maintain the choice in memory when browser storage is unavailable.
    }
    window.dispatchEvent(new Event(consentEvent));
}
