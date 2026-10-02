import Image from "next/image";
import type { ReactNode } from "react";

import { AuthBrand } from "@/features/auth/components/auth-brand";

interface AuthStateLayoutProps {
    title: string;
    iconSrc?: string;
    iconAlt?: string;
    children: ReactNode;
}

export function AuthStateLayout({ title, iconSrc, iconAlt = "", children }: AuthStateLayoutProps) {
    return (
        <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-white px-4 py-10 text-[#1a1c1e]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgba(184,10,55,0.05)] to-transparent" />
            <div className="pointer-events-none absolute -top-40 right-[-12rem] size-[34rem] rounded-full bg-[rgba(253,140,157,0.18)] blur-3xl" />
            <div className="pointer-events-none absolute -bottom-64 left-[-14rem] size-[36rem] rounded-full bg-[rgba(253,140,157,0.16)] blur-3xl" />

            <section className="relative z-10 flex w-full max-w-[480px] flex-col items-center gap-8 text-center">
                <AuthBrand />
                <div className="flex w-full flex-col items-center gap-4">
                    <h1 className="text-[32px] leading-10 font-medium tracking-[-0.01em]">
                        {title}
                    </h1>
                    {iconSrc ? (
                        <Image
                            src={iconSrc}
                            alt={iconAlt}
                            width={92}
                            height={92}
                            className="size-[92px]"
                        />
                    ) : null}
                    {children}
                </div>
            </section>
        </main>
    );
}
