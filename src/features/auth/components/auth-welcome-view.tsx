"use client";

import Image from "next/image";

import { AuthBrand } from "@/features/auth/components/auth-brand";

interface AuthWelcomeViewProps {
    redirectTo?: string;
}

export function AuthWelcomeView({ redirectTo }: AuthWelcomeViewProps) {
    return (
        <main id="contenido-principal" tabIndex={-1} className="relative min-h-[100svh] overflow-x-hidden overflow-y-auto bg-white px-4 py-8 text-[#1a1c1e] sm:px-6 sm:py-10 lg:flex lg:items-center">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgba(184,10,55,0.05)] to-transparent" />
            <div className="pointer-events-none absolute -top-24 left-[-7rem] size-96 rounded-full bg-[rgba(253,140,157,0.18)] blur-3xl" />
            <div className="pointer-events-none absolute -right-40 -bottom-40 size-[36rem] rounded-full bg-[rgba(253,140,157,0.16)] blur-3xl" />

            <section className="relative z-10 mx-auto grid w-full max-w-[1120px] grid-cols-1 items-center gap-x-8 gap-y-5 md:grid-cols-[minmax(0,0.9fr)_minmax(320px,1.1fr)] md:grid-rows-[auto_1fr] md:gap-y-7 lg:gap-x-14">
                <div className="flex flex-col items-center gap-5 text-center md:col-start-1 md:row-start-1 md:items-start md:text-left">
                    <div className="flex justify-center md:justify-start">
                        <AuthBrand />
                    </div>
                    <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
                        Bienvenido a Meevent
                    </h1>
                </div>

                <Image
                    src="/auth/welcome-transparent.png"
                    alt="Persona celebrando entre entradas para eventos"
                    width={1280}
                    height={1280}
                    priority
                    className="mx-auto h-auto w-[min(78vw,360px)] drop-shadow-[0_20px_28px_rgba(133,50,67,0.12)] sm:w-[min(68vw,460px)] md:col-start-2 md:row-span-2 md:row-start-1 md:w-full md:max-w-[540px]"
                />

                <div className="mx-auto flex w-full max-w-[460px] flex-col gap-5 text-center md:col-start-1 md:row-start-2 md:mx-0 md:self-start md:text-left">
                    <p className="text-base leading-6 text-[#3f3f3f] sm:text-lg sm:leading-7">
                        Tu cuenta ha sido verificada. Ya puedes descubrir eventos, registrarte y
                        gestionar tu perfil.
                    </p>
                    <button
                        type="button"
                        onClick={() => window.location.assign(redirectTo ?? "/")}
                        className="h-13 w-full rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] px-4 text-base font-medium text-white transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-[#f2405c]/40 focus-visible:outline-none sm:h-14"
                    >
                        ¡Vamos!
                    </button>
                </div>
            </section>
        </main>
    );
}
