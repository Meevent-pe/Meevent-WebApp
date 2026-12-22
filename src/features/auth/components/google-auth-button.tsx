"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { googleLoginAction, googleRegisterAction } from "@/features/auth/actions/auth.actions";
import { useGoogleOAuthReady } from "@/features/auth/components/google-oauth-provider";
import { publicEnv } from "@/features/auth/config/public-env";

interface GoogleAuthButtonProps {
    mode?: "login" | "register";
    redirectTo?: string;
    designed?: boolean;
    disabled?: boolean;
    registration?: GoogleRegistrationOptions;
    onCredential?: (credential: string) => void;
    onSuccess?: (redirectTo?: string) => void;
    captcha?: { takeToken: () => string; resetChallenge: () => void };
}

export interface GoogleRegistrationOptions {
    accountType: "ATTENDEE" | "ORGANIZER";
    acceptedLegal: boolean;
    acceptedOrganizerLegal: boolean;
    legalVersion: string;
    organizerLegalVersion: string;
}

export function GoogleAuthButton({
    redirectTo,
    designed = false,
    disabled = false,
    registration,
    onCredential,
    onSuccess,
    captcha,
}: GoogleAuthButtonProps) {
    const router = useRouter();
    const isGoogleReady = useGoogleOAuthReady();
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = useState(false);
    const busyRef = useRef(false);
    const optionsRef = useRef({ disabled, registration, onCredential, onSuccess, redirectTo, captcha });

    // Keep the callback current without rebuilding Google's DOM when consent changes.
    useEffect(() => {
        optionsRef.current = { disabled, registration, onCredential, onSuccess, redirectTo, captcha };
    }, [disabled, registration, onCredential, onSuccess, redirectTo, captcha]);

    const googleClientId = publicEnv?.googleClientId;

    useEffect(() => {
        const container = containerRef.current;
        const googleIdentity = window.google?.accounts?.id;

        if (!isGoogleReady || !googleIdentity || !container || !googleClientId) {
            return;
        }

        container.replaceChildren();

        googleIdentity.initialize({
            client_id: googleClientId,
            callback: async ({ credential }) => {
                const { disabled, registration, onCredential, onSuccess, redirectTo, captcha } =
                    optionsRef.current;
                if (disabled || busyRef.current) return;
                busyRef.current = true;
                setIsLoading(true);
                let captchaToken = "";

                try {
                    if (onCredential) {
                        onCredential(credential);
                        return;
                    }
                    captchaToken = captcha?.takeToken() ?? "";
                    if (!captchaToken) {
                        toast.error("Completa la verificación de seguridad e intenta nuevamente.");
                        return;
                    }
                    const result = registration
                        ? await googleRegisterAction({ credential, ...registration }, captchaToken)
                        : await googleLoginAction({ credential }, captchaToken);
                    if (!result.success) {
                        toast.error(result.message);
                        return;
                    }

                    toast.success(result.message);
                    if (onSuccess) {
                        onSuccess(result.redirectTo);
                        return;
                    }

                    router.replace(redirectTo ?? result.redirectTo ?? "/");
                    router.refresh();
                } catch {
                    toast.error("No se pudo completar el acceso con Google.");
                } finally {
                    if (captchaToken) captcha?.resetChallenge();
                    busyRef.current = false;
                    setIsLoading(false);
                }
            },
        });

        let lastWidth = 0;
        const renderButton = () => {
            const width = Math.min(Math.max(container.offsetWidth, 200), 400);
            if (width === lastWidth) return;
            lastWidth = width;
            container.replaceChildren();
            googleIdentity.renderButton(container, {
                theme: "outline",
                size: "large",
                text: "continue_with",
                locale: "es",
                width,
            });
        };
        renderButton();
        const observer = new ResizeObserver(renderButton);
        observer.observe(container);
        return () => {
            observer.disconnect();
            container.replaceChildren();
        };
    }, [googleClientId, isGoogleReady, router]);

    const separator = designed ? (
        <div className="flex items-center gap-3 text-xs font-medium text-[#8a8a8a]">
            <span className="h-px flex-1 bg-[#ececec]" />
            <span>o continúa con</span>
            <span className="h-px flex-1 bg-[#ececec]" />
        </div>
    ) : null;

    return (
        <div className="space-y-3">
            {separator}
            <div
                className={`relative mx-auto min-h-10 w-full max-w-[400px] motion-safe:transition-opacity motion-safe:duration-300 ${disabled || isLoading ? "cursor-not-allowed opacity-45" : ""}`}
                aria-busy={isLoading}
                aria-disabled={disabled || isLoading}
                inert={disabled || isLoading}
            >
                {/* Google owns this empty host exclusively. React never mounts children inside it. */}
                <div
                    ref={containerRef}
                    data-google-button-host=""
                    className={`flex min-h-10 items-center justify-center overflow-hidden ${!isGoogleReady || !googleClientId ? "hidden" : ""} ${disabled || isLoading ? "pointer-events-none" : ""}`}
                />
                {!isGoogleReady || !googleClientId ? (
                    <button
                        type="button"
                        disabled
                        className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#dadce0] bg-white px-3 text-sm font-medium text-[#3c4043] shadow-xs"
                    >
                        <Image src="/auth/google.svg" alt="" width={18} height={18} />
                        Continuar con Google
                    </button>
                ) : null}
            </div>

            {isLoading ? (
                <p className="text-center text-sm text-neutral-500">
                    Validando tu cuenta de Google...
                </p>
            ) : null}

            {!googleClientId ? (
                <p className="text-center text-xs text-neutral-500">
                    Google Sign-In no está configurado en este ambiente.
                </p>
            ) : null}
        </div>
    );
}
