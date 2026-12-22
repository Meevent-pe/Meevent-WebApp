"use client";

import Link from "next/link";
import { ChevronDown, Compass, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { AccountNavigation } from "@/features/auth/components/account-navigation";
import { AttendeeLoginDialog } from "@/features/auth/components/attendee-login-dialog";
import { registrationHref } from "@/features/auth/lib/auth-navigation";
import type { UserRole } from "@/features/auth/lib/session-claims";
import {
    CategoryIcon,
    CategoryNavigationLinks,
    groupCatalogCategories,
} from "@/features/events/catalog/category-navigation";
import { createEventHref } from "@/features/organizer/lib/create-event-link";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";

export function AttendeeHeader({
    role,
    categories,
    returnTo,
    searchQuery,
    primarySearchId,
    preview,
}: {
    role?: UserRole;
    categories: { slug: string; name: string }[];
    returnTo?: string;
    searchQuery?: string;
    primarySearchId?: string;
    preview?: boolean;
}) {
    const [searchAboveHeader, setSearchAboveHeader] = useState(false);
    useEffect(() => {
        if (!primarySearchId) return;
        const primarySearch = document.getElementById(primarySearchId);
        if (!primarySearch) return;
        const update = () =>
            setSearchAboveHeader(primarySearch.getBoundingClientRect().bottom <= 64);
        const observer = new ResizeObserver(update);
        observer.observe(primarySearch);
        window.addEventListener("scroll", update, { passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", update);
        };
    }, [primarySearchId]);

    const showSearch = !primarySearchId || searchAboveHeader;
    const registerHref = registrationHref(returnTo);
    const { primary, secondary } = groupCatalogCategories(categories);
    return (
        <>
            <div aria-hidden="true" className={primarySearchId ? "h-16" : "h-29 lg:h-16"} />
            <header className="fixed inset-x-0 top-0 z-40 border-b border-[#ebdfe3] bg-white shadow-[0_3px_16px_#2918200a]">
                <nav
                    inert={preview}
                    aria-label="Navegación principal"
                    className={cn(
                        "mx-auto grid max-w-[86rem] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] grid-rows-[4rem] items-center gap-x-2 px-4 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5 sm:px-6 lg:px-8",
                        showSearch && "lg:grid-cols-[auto_auto_minmax(10rem,1fr)_auto]"
                    )}
                >
                    <Link
                        href="/"
                        aria-label="Meevent, inicio"
                        className="text-meevent-primary col-start-2 row-start-1 block w-23 justify-self-center sm:col-start-1 sm:w-27"
                    >
                        <MeeventLogo />
                    </Link>
                    <Popover>
                        <PopoverTrigger
                            aria-label="Descubrir"
                            className={buttonVariants({
                                variant: "ghost",
                                size: "sm",
                                className:
                                    "col-start-1 row-start-1 gap-1 justify-self-start px-1 text-xs min-[375px]:gap-1.5 min-[375px]:px-2 sm:col-start-2 sm:gap-2 sm:px-3 sm:text-sm",
                            })}
                        >
                            <Compass
                                className="text-meevent-ink size-4 min-[410px]:hidden sm:block"
                                aria-hidden="true"
                            />
                            <span className="hidden min-[410px]:inline">Descubrir</span>
                            <ChevronDown className="size-3" aria-hidden="true" />
                        </PopoverTrigger>
                        <PopoverContent
                            aria-label="Descubrir eventos"
                            align="start"
                            className="z-40 w-64 p-2"
                        >
                            <Link
                                href="/"
                                className="text-meevent-ink block rounded-md px-3 py-2 text-sm font-semibold hover:bg-rose-50"
                            >
                                Todos los eventos
                            </Link>
                            {categories.length > 0 && (
                                <div className="mt-1 max-h-[min(60dvh,var(--radix-popover-content-available-height))] overflow-y-auto border-t border-neutral-100 pt-1">
                                    <CategoryNavigationLinks categories={primary} />
                                    {secondary.length > 0 && (
                                        <details className="group mt-1 border-t border-neutral-100 pt-1">
                                            <summary className="focus-visible:outline-meevent-ink flex cursor-pointer list-none items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-rose-50 [&::-webkit-details-marker]:hidden">
                                                <CategoryIcon slug="otros" />
                                                <span className="flex-1">Otros</span>
                                                <ChevronDown
                                                    className="size-4 text-neutral-500 group-open:rotate-180"
                                                    aria-hidden="true"
                                                />
                                            </summary>
                                            <div className="ml-3 border-l border-neutral-100 pl-2">
                                                <CategoryNavigationLinks categories={secondary} />
                                            </div>
                                        </details>
                                    )}
                                </div>
                            )}
                            <Link
                                href="/ayuda"
                                className="text-meevent-ink mt-1 block rounded-md border-t border-neutral-100 px-3 py-2 text-sm font-medium hover:bg-rose-50"
                            >
                                Centro de ayuda
                            </Link>
                        </PopoverContent>
                    </Popover>
                    {showSearch && (
                        <form
                            method="get"
                            action="/#resultados"
                            role="search"
                            aria-label="Buscar desde la navegación"
                            className="motion-safe:animate-in motion-safe:fade-in col-span-3 row-start-2 mb-2.5 flex h-10 min-w-0 items-center gap-1 rounded-lg border border-[#ebdfe3] bg-[#fcf9fa] px-1.5 duration-200 lg:col-span-1 lg:col-start-3 lg:row-start-1 lg:mb-0"
                        >
                            <Input
                                name="q"
                                defaultValue={searchQuery}
                                type="search"
                                aria-label="Buscar eventos desde la navegación"
                                placeholder="Buscar eventos u organizadores"
                                className="h-9 min-w-0 border-0 bg-transparent shadow-none"
                            />
                            <Button
                                size="sm"
                                variant="ghost"
                                type="submit"
                                className="text-meevent-ink size-8 shrink-0 p-0"
                                aria-label="Buscar"
                            >
                                <Search className="size-4" aria-hidden="true" />
                            </Button>
                        </form>
                    )}
                    <div
                        className={cn(
                            "col-start-3 row-start-1 flex items-center gap-1.5 justify-self-end sm:gap-3",
                            showSearch && "lg:col-start-4"
                        )}
                    >
                        <Link
                            href={createEventHref(role)}
                            aria-label="Crea tu propio evento"
                            className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                                className:
                                    "text-meevent-ink hover:text-meevent-ink border-rose-200 bg-rose-50 hover:bg-rose-100 max-sm:hidden!",
                            })}
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            <span className="hidden sm:inline">Crea tu propio evento</span>
                        </Link>
                        {role ? (
                            <AccountNavigation role={role} />
                        ) : (
                            <>
                                <Link
                                    href={registerHref}
                                    className="hidden text-sm font-medium text-neutral-700 hover:underline md:inline-flex"
                                >
                                    Registrarse
                                </Link>
                                <AttendeeLoginDialog
                                    redirectTo={returnTo}
                                    trigger={
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="text-meevent-ink border-rose-200 px-2.5 text-xs sm:px-3 sm:text-sm"
                                        >
                                            Iniciar sesión
                                        </Button>
                                    }
                                />
                            </>
                        )}
                    </div>
                </nav>
            </header>
        </>
    );
}
