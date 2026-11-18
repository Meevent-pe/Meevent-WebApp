import Image from "next/image";
import type { ReactNode } from "react";

import { AuthBrand } from "@/features/auth/components/auth-brand";
import { cn } from "@/shared/lib/utils";
import styles from "./auth-state-layout.module.css";

interface AuthStateLayoutProps {
    title: string;
    iconSrc?: string;
    iconAlt?: string;
    animatedBackground?: boolean;
    children: ReactNode;
}

export function AuthStateLayout({
    title,
    iconSrc,
    iconAlt = "",
    animatedBackground = false,
    children,
}: AuthStateLayoutProps) {
    return (
        <main id="contenido-principal" tabIndex={-1} className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-white px-4 py-10 text-[#1a1c1e]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgba(184,10,55,0.05)] to-transparent" />
                <div
                    className={cn(
                        "absolute -top-40 right-[-12rem] size-[34rem] rounded-full bg-[rgba(253,140,157,0.18)] blur-3xl",
                        animatedBackground && styles.upperGlow
                    )}
                />
                <div
                    className={cn(
                        "absolute -bottom-64 left-[-14rem] size-[36rem] rounded-full bg-[rgba(253,140,157,0.16)] blur-3xl",
                        animatedBackground && styles.lowerGlow
                    )}
                />
                {animatedBackground && <span className={styles.glints} />}
            </div>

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
