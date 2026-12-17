"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactElement } from "react";
import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";
import { GoogleOAuthProvider } from "./google-oauth-provider";
import { LoginForm } from "./login-form";

export function AttendeeLoginDialog({
    trigger,
    redirectTo,
    guest = false,
}: {
    trigger: ReactElement;
    redirectTo?: string;
    guest?: boolean;
}) {
    return (
        <Dialog.Root>
            <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="motion-safe:data-[state=open]:animate-in motion-safe:fade-in fixed inset-0 z-50 bg-[#25151e]/65 backdrop-blur-[2px]" />
                <Dialog.Content className="motion-safe:data-[state=open]:animate-in motion-safe:fade-in fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl border border-rose-100 bg-white shadow-2xl md:max-w-4xl md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
                    <Dialog.Close
                        className="absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-lg bg-white text-neutral-600 hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-600"
                        aria-label="Cerrar"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </Dialog.Close>
                    <div
                        aria-hidden="true"
                        className="relative isolate hidden overflow-hidden bg-[#531a34] md:flex md:items-end"
                    >
                        <Image
                            src="/auth/login-hero.webp"
                            alt=""
                            fill
                            sizes="410px"
                            className="object-cover object-[60%_center]"
                        />
                        <div className="absolute inset-0 bg-linear-to-t from-[#2b101e]/95 via-[#641a39]/20 to-transparent" />
                        <div className="relative flex items-center gap-2.5 p-8 text-white">
                            <MeeventMonogram className="size-9" />
                            <MeeventLogo className="w-28" showUnderline={false} />
                        </div>
                    </div>
                    <div className="min-w-0 px-5 pt-6 pb-6 sm:px-9 sm:pb-8 md:pt-10">
                        <div
                            aria-hidden="true"
                            className="mb-5 flex items-center gap-2 text-[#291820] md:hidden"
                        >
                            <MeeventMonogram className="size-8" />
                            <MeeventLogo className="w-24" showUnderline={false} />
                        </div>
                        <Dialog.Title className="pr-9 text-2xl font-semibold tracking-tight text-[#291820] md:text-3xl">
                            Inicia sesión en Meevent
                        </Dialog.Title>
                        <Dialog.Description className="mt-1.5 mb-6 text-sm text-neutral-600">
                            {guest
                                ? "Accede a tu cuenta para continuar con tu selección."
                                : "Accede con tu correo o con Google."}
                        </Dialog.Description>
                        <GoogleOAuthProvider>
                            <LoginForm redirectTo={redirectTo} compact />
                        </GoogleOAuthProvider>
                        {guest && redirectTo && (
                            <Dialog.Close asChild>
                                <Link
                                    href={redirectTo}
                                    className="text-meevent-ink mt-5 block border-t border-neutral-100 pt-4 text-center text-sm font-semibold hover:underline"
                                >
                                    Continuar como invitado
                                </Link>
                            </Dialog.Close>
                        )}
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
