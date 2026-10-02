"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { googleLoginAction, googleRegisterAction } from "@/features/auth/actions/auth.actions";
import { useGoogleOAuthReady } from "@/features/auth/components/google-oauth-provider";
import { publicEnv } from "@/features/auth/config/public-env";
import { FormAlert } from "@/shared/components/forms/form-alert";

export interface GoogleRegistrationOptions {
    accountType: "ATTENDEE" | "ORGANIZER";
    acceptedLegal: boolean;
    acceptedOrganizerLegal: boolean;
    legalVersion: string;
    organizerLegalVersion: string;
}

export function GoogleAuthButton({
    redirectTo,
    registration,
    onCredential,
    disabled = false,
}: {
    redirectTo?: string;
    registration?: GoogleRegistrationOptions;
    onCredential?: (credential: string) => void;
    disabled?: boolean;
}) {
    const router = useRouter();
    const isGoogleReady = useGoogleOAuthReady();
    const containerRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const busyRef = useRef(false);

    const googleClientId = publicEnv?.googleClientId;

    useEffect(() => {
        const container = containerRef.current;
        const google = window.google;

        if (!isGoogleReady || !google || !container || !googleClientId) {
            return;
        }

        container.replaceChildren();

        google.accounts.id.initialize({
            client_id: googleClientId,
            callback: async ({ credential }) => {
                if (disabled || busyRef.current) return;
                busyRef.current = true;
                setIsLoading(true);
                setError(null);

                try {
                    if (onCredential) {
                        onCredential(credential);
                        return;
                    }
                    const result = registration
                        ? await googleRegisterAction({ credential, ...registration })
                        : await googleLoginAction({ credential });
                    if (!result.success) {
                        setError(result.message);
                        return;
                    }

                    router.replace(redirectTo ?? result.redirectTo ?? "/");
                    router.refresh();
                } catch {
                    setError("No se pudo completar el acceso con Google.");
                } finally {
                    busyRef.current = false;
                    setIsLoading(false);
                }
            },
        });

        let lastWidth = 0;
        const renderButton = () => {
            const width = Math.min(400, Math.max(container.offsetWidth, 200));
            if (width === lastWidth) return;
            lastWidth = width;
            container.replaceChildren();
            google.accounts.id.renderButton(container, {
                theme: "outline",
                size: "large",
                text: "continue_with",
                locale: "es",
                width,
                shape: "pill",
            });
        };
        renderButton();
        const observer = new ResizeObserver(renderButton);
        observer.observe(container);
        return () => {
            observer.disconnect();
            container.replaceChildren();
        };
    }, [googleClientId, isGoogleReady, redirectTo, router, registration, onCredential, disabled]);

    return (
        <div className="space-y-3">
            <div
                ref={containerRef}
                className="flex min-h-11 w-full justify-center overflow-hidden"
                aria-busy={isLoading}
                inert={disabled || isLoading}
            />

            {isLoading ? (
                <p className="text-center text-sm text-neutral-500">
                    Validando tu cuenta de Google...
                </p>
            ) : null}

            {!googleClientId ? (
                <FormAlert
                    type="error"
                    message="Google Sign-In no está configurado en este ambiente."
                />
            ) : null}

            {error ? <FormAlert type="error" message={error} /> : null}
        </div>
    );
}
