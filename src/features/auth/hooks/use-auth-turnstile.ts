"use client";

import { useCallback, useRef, useState } from "react";

export function useAuthTurnstile() {
    const token = useRef("");
    const submitting = useRef(false);
    const [ready, setReady] = useState(false);
    const [challenge, setChallenge] = useState(0);

    const onToken = useCallback((value: string) => {
        if (submitting.current) return;
        token.current = value;
        setReady(Boolean(value));
    }, []);

    const takeToken = useCallback(() => {
        if (submitting.current || !token.current) return "";
        submitting.current = true;
        const value = token.current;
        token.current = "";
        setReady(false);
        return value;
    }, []);

    const resetChallenge = useCallback(() => {
        token.current = "";
        submitting.current = false;
        setReady(false);
        setChallenge((value) => value + 1);
    }, []);

    return { ready, challenge, onToken, takeToken, resetChallenge };
}
