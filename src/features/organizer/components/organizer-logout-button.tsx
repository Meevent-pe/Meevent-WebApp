"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { logoutAction } from "@/features/auth/actions/auth.actions";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { SidebarMenuButton } from "@/shared/components/ui/sidebar";
import { Spinner } from "@/shared/components/ui/spinner";

export function OrganizerLogoutButton() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    function logout() {
        startTransition(async () => {
            setError(null);
            try {
                const result = await logoutAction();
                if (!result.success) {
                    setError(result.message);
                    return;
                }
                setOpen(false);
                router.replace("/iniciar-sesion");
                router.refresh();
            } catch {
                setError("No pudimos cerrar tu sesión. Inténtalo nuevamente.");
            }
        });
    }

    return (
        <AlertDialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (isPending) return;
                if (nextOpen) setError(null);
                setOpen(nextOpen);
            }}
        >
            <AlertDialogTrigger asChild>
                <SidebarMenuButton tooltip="Cerrar sesión" aria-label="Cerrar sesión">
                    <LogOut aria-hidden="true" />
                    <span className="@max-[64px]/sidebar:hidden">Cerrar sesión</span>
                </SidebarMenuButton>
            </AlertDialogTrigger>
            <AlertDialogContent
                size="sm"
                className="w-[calc(100%-2rem)] gap-5 rounded-3xl border-rose-100 bg-linear-to-b from-rose-50/80 via-white to-white p-5 shadow-xl data-[size=sm]:max-w-sm sm:p-6"
                onEscapeKeyDown={(event) => {
                    if (isPending) event.preventDefault();
                }}
            >
                <AlertDialogHeader className="gap-2">
                    <AlertDialogMedia
                        aria-hidden="true"
                        className="text-meevent-ink mb-1 size-12 rounded-2xl bg-rose-100"
                    >
                        <LogOut className="size-5" />
                    </AlertDialogMedia>
                    <AlertDialogTitle className="text-xl tracking-tight">
                        ¿Deseas cerrar sesión?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="leading-6 text-neutral-600">
                        Tendrás que iniciar sesión para volver al panel.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                {error && (
                    <p
                        role="alert"
                        className="rounded-xl bg-rose-50 px-3 py-2 text-center text-sm text-red-800"
                    >
                        {error}
                    </p>
                )}
                <AlertDialogFooter className="gap-2.5 group-data-[size=sm]/alert-dialog-content:grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))]">
                    <AlertDialogCancel
                        className="min-h-11 rounded-xl border-neutral-200 bg-white hover:bg-neutral-50"
                        disabled={isPending}
                    >
                        Seguir en el panel
                    </AlertDialogCancel>
                    <Button
                        className="bg-meevent-ink hover:bg-meevent-ink/90 min-h-11 rounded-xl"
                        disabled={isPending}
                        onClick={logout}
                    >
                        {isPending && <Spinner aria-hidden="true" />}
                        {isPending ? "Cerrando sesión…" : "Cerrar sesión"}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
