import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { cn } from "@/shared/lib/utils";

interface AuthCardProps {
    title: string;
    description: string;
    children: ReactNode;
    wide?: boolean;
}

export function AuthCard({ title, description, children, wide = false }: AuthCardProps) {
    return (
        <main className="meevent-account-ui min-h-screen bg-[#faf8f9] px-4 py-6 sm:px-8 lg:py-8">
            <div className="mx-auto mb-7 flex max-w-6xl items-center justify-between">
                <Link
                    href="/"
                    aria-label="Meevent, volver al inicio"
                    className="text-meevent-primary w-28 sm:w-32"
                >
                    <MeeventLogo className="h-auto w-full" />
                </Link>
                <Link
                    href="/"
                    className="flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-950"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Volver al inicio
                </Link>
            </div>
            <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
                <aside className="relative hidden min-h-[680px] overflow-hidden rounded-[2rem] bg-[#AB2037] p-10 text-white lg:flex lg:flex-col lg:justify-between">
                    <div className="absolute inset-0 bg-[url('/ui/foto-hero-2_1.png')] bg-cover bg-center opacity-35" />
                    <div className="absolute inset-0 bg-linear-to-b from-[#AB2037]/40 via-[#AB2037]/20 to-[#750013]/95" />
                    <p className="relative w-fit rounded-full border border-white/30 px-4 py-2 text-xs font-medium tracking-wider uppercase">
                        Vive más. Planea mejor.
                    </p>
                    <div className="relative space-y-6">
                        <h2 className="text-4xl leading-tight font-semibold tracking-tight">
                            Tus mejores planes
                            <br />
                            empiezan aquí<span className="text-meevent-primary">.</span>
                        </h2>
                        <p className="max-w-sm text-base leading-7 text-white/85">
                            Encuentra tu próximo plan o dale vida a ese evento que tienes en mente.
                            Todo comienza con tu cuenta Meevent.
                        </p>
                        <div className="flex items-center gap-3 border-t border-white/20 pt-6 text-sm">
                            <span className="flex size-9 items-center justify-center rounded-full bg-white/15">
                                <ArrowUpRight className="size-4" aria-hidden="true" />
                            </span>
                            Una cuenta. Más posibilidades.
                        </div>
                    </div>
                </aside>
                <section
                    className={cn(
                        "mx-auto w-full min-w-0 rounded-[1.5rem] border border-neutral-200/70 bg-white p-6 shadow-sm sm:p-9",
                        wide ? "max-w-xl" : "max-w-lg"
                    )}
                >
                    <header className="mb-7">
                        <p className="text-meevent-primary mb-3 text-xs font-semibold tracking-[0.15em] uppercase">
                            Tu cuenta Meevent
                        </p>
                        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950">
                            {title}
                        </h1>
                        <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
                    </header>

                    {children}
                </section>
            </div>
            <p className="mx-auto mt-8 max-w-6xl text-center text-xs text-neutral-500 lg:text-right">
                Meevent · Los planes se viven juntos.
            </p>
        </main>
    );
}
