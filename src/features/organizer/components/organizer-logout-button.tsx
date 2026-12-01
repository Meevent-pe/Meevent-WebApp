"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";

import { logoutAction } from "@/features/auth/actions/auth.actions";
import { Button } from "@/shared/components/ui/button";

export function OrganizerLogoutButton({ compact = false }: { compact?: boolean }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    function logout() {
        startTransition(async () => {
            setError(null);
            const result = await logoutAction();
            if (!result.success) {
                setError(result.message);
                return;
            }
            router.replace("/iniciar-sesion");
            router.refresh();
        });
    }

    return (
        <div>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                className={compact ? "size-9 px-0" : "w-full justify-start"}
                onClick={logout}
                disabled={isPending}
                aria-label={compact ? "Cerrar sesión" : undefined}
            >
                <LogOut className="size-4" aria-hidden="true" />
                {compact ? null : isPending ? "Cerrando sesión..." : "Cerrar sesión"}
            </Button>
            {error ? (
                <p role="alert" className="text-xs text-red-700">
                    {error}
                </p>
            ) : null}
        </div>
    );
}
