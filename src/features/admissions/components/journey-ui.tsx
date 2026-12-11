import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Ticket } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { cn } from "@/shared/lib/utils";

export const privatePage = { robots: { index: false, follow: false } };
export const panel =
    "space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs sm:space-y-5 sm:p-6";
export const linkStyle =
    "font-semibold text-meevent-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-meevent-ink focus-visible:outline-offset-4";

export function JourneyHeading({
    title,
    children,
    icon,
    action,
}: {
    title: string;
    children?: ReactNode;
    icon?: ReactNode;
    action?: ReactNode;
}) {
    return (
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200/80 pb-5 sm:gap-6">
            <div className="min-w-0 basis-full space-y-2 sm:flex-1">
                {icon && (
                    <span className="text-meevent-ink grid size-11 place-items-center rounded-xl bg-rose-50">
                        {icon}
                    </span>
                )}
                <h1 className="text-3xl leading-tight font-semibold tracking-[-0.035em] break-words text-[#291820] sm:text-4xl">
                    {title}
                </h1>
                {children && (
                    <div className="space-y-2 text-sm leading-6 text-neutral-600">{children}</div>
                )}
            </div>
            {action}
        </header>
    );
}

export function JourneyBack({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Link
            href={href}
            className={cn(linkStyle, "inline-flex min-h-9 items-center gap-2 rounded-md text-sm")}
        >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {children}
        </Link>
    );
}

const tones = {
    neutral: "bg-neutral-100 text-neutral-700",
    brand: "bg-rose-50 text-meevent-ink",
    success: "bg-emerald-50 text-emerald-800",
    warning: "bg-amber-50 text-amber-900",
    danger: "bg-red-50 text-red-800",
};

export function JourneyStatus({
    children,
    tone = "neutral",
}: {
    children: ReactNode;
    tone?: keyof typeof tones;
}) {
    return (
        <span
            className={cn(
                "inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-xs leading-5 font-semibold",
                tones[tone]
            )}
        >
            {children}
        </span>
    );
}

export function JourneyEmpty({
    title,
    children,
    action,
}: {
    title: string;
    children?: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-5 py-9 text-center">
            <span className="text-meevent-ink grid size-11 place-items-center rounded-xl bg-white shadow-xs">
                <CalendarDays aria-hidden="true" className="size-5" />
            </span>
            <p className="font-semibold text-neutral-900">{title}</p>
            {children && (
                <div className="max-w-sm text-sm leading-6 text-neutral-600">{children}</div>
            )}
            {action}
        </div>
    );
}

export function JourneyError({
    message = "No pudimos cargar esta información. Vuelve a intentarlo.",
}: {
    message?: string;
}) {
    return <FormAlert type="error" message={message} />;
}

export function AccountJourney({ children }: { children: ReactNode }) {
    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="meevent-account-ui min-h-screen bg-neutral-50 px-4 py-6 sm:px-8"
        >
            <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
                <nav
                    className="flex flex-wrap items-center justify-between gap-4 pb-2 text-sm"
                    aria-label="Navegación de la cuenta"
                >
                    <Link
                        href="/"
                        aria-label="Meevent, explorar eventos"
                        className="text-meevent-primary w-28"
                    >
                        <MeeventLogo />
                    </Link>
                    <div className="flex flex-wrap items-center gap-4">
                        <Link
                            className={cn(
                                linkStyle,
                                "inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full"
                            )}
                            href="/"
                        >
                            <Ticket className="size-4" aria-hidden="true" />
                            <span className="sr-only min-[420px]:not-sr-only">
                                Explorar eventos
                            </span>
                        </Link>
                        <Link
                            className={cn(buttonVariants({ variant: "outline" }), "rounded-full")}
                            href="/cuenta/ajustes"
                        >
                            Mi cuenta
                        </Link>
                    </div>
                </nav>
                {children}
            </div>
        </main>
    );
}

export function Pagination({
    path,
    current,
    total,
    filters = {},
    section,
}: {
    path: string;
    current: number;
    total: number;
    filters?: Record<string, string>;
    section?: string;
}) {
    const href = (page: number) =>
        `${path}?${new URLSearchParams({ ...filters, page: String(page) })}${section ? `#${section}` : ""}`;
    if (total <= 1 && current === 0) return null;
    return (
        <nav aria-label="Paginación" className="flex flex-wrap items-center gap-3">
            {current > 0 && (
                <Link className={buttonVariants({ variant: "outline" })} href={href(current - 1)}>
                    <ChevronLeft aria-hidden="true" className="size-4" /> Anterior
                </Link>
            )}
            <span className="text-sm">
                Página {current + 1}
                {total > 0 ? ` de ${total}` : ""}
            </span>
            {current + 1 < total && (
                <Link className={buttonVariants({ variant: "outline" })} href={href(current + 1)}>
                    Siguiente <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
            )}
        </nav>
    );
}
