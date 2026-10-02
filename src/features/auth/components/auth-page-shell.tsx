import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { AuthBrand } from "@/features/auth/components/auth-brand";

interface AuthPageShellProps {
    children: ReactNode;
    heroSrc: string;
    heroAlt: string;
    backHref?: string;
}

export function AuthPageShell({ children, heroSrc, heroAlt, backHref = "/" }: AuthPageShellProps) {
    return (
        <main className="relative min-h-[100svh] overflow-hidden bg-[#fcfcfc] text-black lg:flex">
            <div className="relative hidden min-h-[100svh] flex-1 overflow-hidden lg:block">
                <Image
                    src={heroSrc}
                    alt={heroAlt}
                    fill
                    priority
                    sizes="(min-width: 1400px) 60vw, (min-width: 1024px) calc(100vw - 560px), 0px"
                    className="object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-r from-transparent from-[62%] to-black/20" />
            </div>

            <section className="relative flex min-h-[100svh] w-full flex-col gap-4 overflow-hidden bg-white px-4 py-8 lg:w-2/5 lg:min-w-[560px] lg:shrink-0 lg:gap-6 lg:px-20">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[rgba(184,10,55,0.05)] to-transparent" />
                <div className="pointer-events-none absolute -top-14 right-[-83px] size-48 rounded-full bg-[rgba(253,140,157,0.2)] blur-2xl lg:top-[34px] lg:right-[-48px]" />

                <Link
                    href={backHref}
                    className="relative z-10 flex h-9 w-full shrink-0 items-center gap-2.5 py-2 text-base leading-none"
                >
                    <Image src="/auth/arrow-left.svg" alt="" width={20} height={20} />
                    <span>Atrás</span>
                </Link>

                <div className="relative z-10 flex min-h-0 flex-1 flex-col items-start justify-center gap-4 lg:gap-16">
                    <div className="flex h-11 w-full shrink-0 items-center justify-center py-2">
                        <AuthBrand />
                    </div>
                    {children}
                </div>
            </section>
        </main>
    );
}
