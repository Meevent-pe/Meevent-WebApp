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
}

export interface GoogleRegistrationOptions {
    accountType: "ATTENDEE" | "ORGANIZER";
    acceptedLegal: boolean;
    acceptedOrganizerLegal: boolean;
    legalVersion: string;
    organizerLegalVersion: string;
}

export function GoogleAuthButton({
    mode = "login",
    redirectTo,
    designed = false,
    disabled = false,
    registration,
    onCredential,
    onSuccess,
}: GoogleAuthButtonProps) {
    const router = useRouter();
    const isGoogleReady = useGoogleOAuthReady();
    const containerRef = useRef<HTMLDivElement>(null);
    const [isLoading, setIsLoading] = useState(false);
    const busyRef = useRef(false);

    const googleClientId = publicEnv?.googleClientId;

    useEffect(() => {
        const container = containerRef.current;
        const google = window.google;

        if (disabled || !isGoogleReady || !google || !container || !googleClientId) {
            return;
        }

        container.replaceChildren();

        google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async ({ credential }) => {
                if (disabled || busyRef.current) return;
                busyRef.current = true;
                setIsLoading(true);

                try {
                    if (onCredential) {
                        onCredential(credential);
                        return;
                    }
                    const result = registration
                        ? await googleRegisterAction({ credential, ...registration })
                        : await googleLoginAction({ credential });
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
            google.accounts.id.renderButton(container, {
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
    }, [
        registration,
        onCredential,
        disabled,
        googleClientId,
        isGoogleReady,
        mode,
        onSuccess,
        redirectTo,
        router,
    ]);

    const separator = designed ? (
        <div className="flex items-center gap-3 text-xs font-medium text-[#8a8a8a]">
            <span className="h-px flex-1 bg-[#ececec]" />
            <span>o continúa con</span>
            <span className="h-px flex-1 bg-[#ececec]" />
        </div>
    ) : null;

    if (disabled) {
        return (
            <div className="space-y-3">
                {separator}
                <div
                    className="mx-auto flex h-10 w-full max-w-[400px] cursor-not-allowed items-center justify-center gap-2.5 rounded-md border border-[#dadce0] bg-white px-3 text-sm font-medium text-[#3c4043] opacity-45 shadow-xs"
                    aria-disabled="true"
                >
                    <Image src="/auth/google.svg" alt="" width={18} height={18} />
                    {mode === "register" ? "Registrarse con Google" : "Continuar con Google"}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {separator}
            <div
                ref={containerRef}
                className="mx-auto flex min-h-10 w-full max-w-[400px] items-center justify-center overflow-hidden"
                aria-busy={isLoading}
                aria-disabled={disabled}
                inert={disabled || isLoading}
            >
                {!isGoogleReady ? (
                    <div className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#dadce0] bg-white px-3 text-sm font-medium text-[#3c4043] shadow-xs">
                        <Image src="/auth/google.svg" alt="" width={18} height={18} />
                        {mode === "register" ? "Registrarse con Google" : "Continuar con Google"}
                    </div>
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
