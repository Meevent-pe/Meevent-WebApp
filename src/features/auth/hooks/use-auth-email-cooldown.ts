"use client";

import { useCallback, useEffect, useState } from "react";

export const DEFAULT_AUTH_EMAIL_COOLDOWN_SECONDS = 60;

export function formatAuthEmailCooldown(totalSeconds: number) {
    const safeSeconds = Math.max(0, Math.ceil(totalSeconds));
    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const seconds = safeSeconds % 60;

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function useAuthEmailCooldown() {
    const [secondsRemaining, setSecondsRemaining] = useState(0);

    useEffect(() => {
        if (secondsRemaining <= 0) {
            return;
        }

        const timer = window.setTimeout(() => {
            setSecondsRemaining((current) => Math.max(0, current - 1));
        }, 1000);

        return () => window.clearTimeout(timer);
    }, [secondsRemaining]);

    const startCooldown = useCallback((seconds = DEFAULT_AUTH_EMAIL_COOLDOWN_SECONDS) => {
        setSecondsRemaining(Math.max(1, Math.ceil(seconds)));
    }, []);

    return {
        isCoolingDown: secondsRemaining > 0,
        secondsRemaining,
        startCooldown,
    };
}
