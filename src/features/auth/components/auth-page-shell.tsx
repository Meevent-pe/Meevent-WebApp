import Image, { getImageProps } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { AuthEventStories } from "./auth-event-stories";

import { AuthBrand } from "@/features/auth/components/auth-brand";
import type { RegisterFormValues } from "@/features/auth/schemas/auth.schemas";

interface AuthPageShellProps {
    children: ReactNode;
    heroSrc: string;
    heroAlt: string;
    backHref?: string;
    showEventStories?: boolean;
    storyAudience?: RegisterFormValues["accountType"];
}

export function AuthPageShell({
    children,
    heroSrc,
    heroAlt,
    backHref = "/",
    showEventStories = false,
    storyAudience,
}: AuthPageShellProps) {
    if (showEventStories) {
        return (
            <main
                id="contenido-principal"
                data-auth-entry
                tabIndex={-1}
                className="grid min-h-dvh grid-cols-1 grid-rows-[auto_1fr] bg-[#fbf8f9] text-[#291820] lg:grid-cols-[minmax(0,1fr)_minmax(28rem,42%)]"
            >
                <header className="col-start-1 row-start-1 mx-auto w-full max-w-xl px-5 pt-2 sm:px-8 sm:pt-3 lg:col-start-2 lg:pt-7">
                    <Link
                        href={backHref}
                        className="text-meevent-ink inline-flex min-h-10 w-fit items-center gap-1.5 rounded-md text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                        <Image src="/auth/arrow-left.svg" alt="" width={16} height={16} />
                        Atrás
                    </Link>
                </header>
                <AuthEventStories heroSrc={heroSrc} heroAlt={heroAlt} audience={storyAudience} />
                <section className="col-start-1 row-start-2 mx-auto flex w-full max-w-xl flex-col justify-center gap-2 px-5 py-2.5 sm:gap-3 sm:px-8 sm:py-4 lg:col-start-2 lg:gap-4 lg:py-8">
                    <Link
                        href="/"
                        aria-label="Meevent, inicio"
                        className="focus-visible:outline-meevent-ink self-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 lg:self-start"
                    >
                        <AuthBrand width={156} />
                    </Link>
                    {children}
                </section>
            </main>
        );
    }

    const { props: { srcSet, sizes, ...image } } = getImageProps({
        src: heroSrc,
        alt: heroAlt,
        fill: true,
        sizes: "(min-width: 1400px) 60vw, calc(100vw - 560px)",
        className: "object-cover",
    });

    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="relative min-h-[100svh] overflow-hidden bg-[#fcfcfc] text-black lg:flex"
        >
            <div className="relative hidden min-h-[100svh] flex-1 overflow-hidden lg:block">
                <picture>
                    <source media="(min-width: 1024px)" srcSet={srcSet} sizes={sizes} />
                    <img {...image} src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={heroAlt} />
                </picture>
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
