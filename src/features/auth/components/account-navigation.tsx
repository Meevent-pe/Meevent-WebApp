"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    ChevronDown,
    CircleHelp,
    LayoutDashboard,
    LogOut,
    Settings,
    Ticket,
    UserRound,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useRef, useState, useTransition } from "react";

import { logoutAction } from "@/features/auth/actions/auth.actions";
import type { UserRole } from "@/features/auth/lib/session-claims";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { cn } from "@/shared/lib/utils";

const itemClass =
    "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-[#291820] outline-none data-highlighted:bg-rose-50 data-highlighted:text-meevent-ink";

export function AccountNavigation({ role, light = false }: { role?: UserRole; light?: boolean }) {
    const router = useRouter();
    const trigger = useRef<HTMLButtonElement>(null);
    const openingLogout = useRef(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [error, setError] = useState("");
    const [pending, startTransition] = useTransition();
    const triggerClass = cn(
        "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 sm:px-4",
        light
            ? "border-white/40 text-white hover:bg-white/10 focus-visible:outline-white"
            : "focus-visible:outline-meevent-ink border-neutral-200 text-neutral-800 hover:bg-neutral-100"
    );

    if (!role) {
        return (
            <Link href="/iniciar-sesion" className={triggerClass}>
                <UserRound className="size-4" aria-hidden="true" /> Ingresar
            </Link>
        );
    }

    const links = [
        { href: "/cuenta/entradas", label: "Mis entradas", icon: Ticket },
        {
            href: role === "ORGANIZER" ? "/organizador/ajustes" : "/cuenta/ajustes",
            label: "Ajustes de cuenta",
            icon: Settings,
        },
        ...(role === "ORGANIZER"
            ? [
                  {
                      href: "/organizador/resumen",
                      label: "Ir al dashboard de organizador",
                      icon: LayoutDashboard,
                  },
              ]
            : []),
        { href: "/ayuda", label: "Centro de ayuda", icon: CircleHelp },
    ];

    function confirmLogout() {
        setError("");
        startTransition(async () => {
            try {
                const result = await logoutAction();
                if (!result.success) {
                    setError(result.message);
                    return;
                }
                setLogoutOpen(false);
                router.replace(result.redirectTo ?? "/iniciar-sesion");
                router.refresh();
            } catch {
                setError("No pudimos cerrar tu sesión. Inténtalo nuevamente.");
            }
        });
    }

    return (
        <>
            <DropdownMenu.Root modal={false}>
                <DropdownMenu.Trigger ref={trigger} aria-label="Mi cuenta" className={triggerClass}>
                    <UserRound className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden min-[450px]:inline">Mi cuenta</span>
                    <ChevronDown className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                    <DropdownMenu.Content
                        align="end"
                        sideOffset={8}
                        collisionPadding={12}
                        className="motion-safe:data-[state=open]:animate-in motion-safe:fade-in z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[#ebdfe3] bg-white p-1.5 shadow-[0_12px_36px_#29182020] duration-150"
                        onCloseAutoFocus={(event) => {
                            if (openingLogout.current) {
                                event.preventDefault();
                                openingLogout.current = false;
                            }
                        }}
                    >
                        {links.map(({ href, label, icon: Icon }) => (
                            <DropdownMenu.Item key={href} asChild className={itemClass}>
                                <Link href={href}>
                                    <Icon
                                        aria-hidden="true"
                                        className="text-meevent-ink size-4 shrink-0"
                                    />
                                    {label}
                                </Link>
                            </DropdownMenu.Item>
                        ))}
                        <DropdownMenu.Separator className="my-1 border-t border-[#f1e6ea]" />
                        <DropdownMenu.Item
                            className={cn(itemClass, "text-meevent-ink")}
                            onSelect={() => {
                                openingLogout.current = true;
                                setError("");
                                setLogoutOpen(true);
                            }}
                        >
                            <LogOut className="size-4 shrink-0" aria-hidden="true" /> Cerrar sesión
                        </DropdownMenu.Item>
                    </DropdownMenu.Content>
                </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <AlertDialog
                open={logoutOpen}
                onOpenChange={(open) => {
                    if (!pending) setLogoutOpen(open);
                }}
            >
                <AlertDialogContent
                    className="border-[#ebdfe3] bg-white sm:max-w-sm"
                    onEscapeKeyDown={(event) => {
                        if (pending) event.preventDefault();
                    }}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        trigger.current?.focus();
                    }}
                >
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Cerrar sesión?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Puedes volver a iniciar sesión para consultar tus entradas.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {error && (
                        <p
                            role="alert"
                            className="rounded-md bg-rose-50 px-3 py-2 text-sm text-red-800"
                        >
                            {error}
                        </p>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
                        <Button
                            onClick={confirmLogout}
                            disabled={pending}
                            className="bg-meevent-ink hover:bg-meevent-ink/90"
                        >
                            {pending && <Spinner aria-hidden="true" />}
                            {pending ? "Cerrando sesión…" : "Cerrar sesión"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
