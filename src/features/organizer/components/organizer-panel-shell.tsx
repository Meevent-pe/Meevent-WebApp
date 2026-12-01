"use client";

import { ChevronLeft, ChevronRight, Plus, Settings } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from "@/shared/components/ui/sidebar";
import { OrganizerAvatar } from "./organizer-avatar";
import { OrganizerDashboardNav } from "./organizer-dashboard-nav";
import { OrganizerLogoutButton } from "./organizer-logout-button";

function OrganizerSidebar({ name, logoUrl }: { name: string; logoUrl: string | null }) {
    const { open, setOpenMobile, toggleSidebar } = useSidebar();
    const closeMobile = () => setOpenMobile(false);

    return (
        <Sidebar collapsible="icon" id="organizer-sidebar">
            <button
                type="button"
                aria-label={open ? "Contraer menú" : "Expandir menú"}
                aria-expanded={open}
                aria-controls="organizer-sidebar"
                onClick={toggleSidebar}
                className="text-meevent-ink focus-visible:ring-sidebar-ring absolute top-1/2 left-full z-20 hidden size-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-rose-200 bg-white shadow-sm transition-colors hover:border-rose-300 hover:bg-rose-50 focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none md:flex"
            >
                {open ? (
                    <ChevronLeft className="size-4" aria-hidden="true" />
                ) : (
                    <ChevronRight className="size-4" aria-hidden="true" />
                )}
            </button>
            <SidebarHeader className="after:bg-sidebar-foreground/25 relative gap-1 border-b border-transparent p-3 after:absolute after:inset-x-[18%] after:bottom-0 after:h-px @max-[64px]/sidebar:px-[calc((var(--sidebar-width-icon)-2rem-1px)/2)]">
                <Link
                    href="/organizador/resumen"
                    onClick={closeMobile}
                    aria-label="Ir al dashboard de Meevent"
                    className="text-sidebar-foreground flex h-10 items-center justify-center gap-2 @max-[64px]/sidebar:my-1 @max-[64px]/sidebar:size-8"
                >
                    <MeeventMonogram className="size-8 shrink-0" />
                    <MeeventLogo
                        className="h-auto w-20 @max-[64px]/sidebar:hidden"
                        showUnderline={false}
                    />
                </Link>
            </SidebarHeader>

            <SidebarContent className="gap-0 pt-2">
                <SidebarMenu className="px-3 @max-[64px]/sidebar:px-[calc((var(--sidebar-width-icon)-2.5rem-1px)/2)]">
                    <SidebarMenuItem className="flex h-12 items-center">
                        <SidebarMenuButton
                            asChild
                            tooltip="Crear evento"
                            className="bg-meevent-ink hover:bg-meevent-ink/80 active:bg-meevent-ink min-h-10 font-medium text-white hover:text-white active:text-white motion-safe:active:scale-[0.98] @max-[64px]/sidebar:min-w-10 @max-[64px]/sidebar:justify-center @max-[64px]/sidebar:p-0!"
                        >
                            <Link
                                href="/organizador/eventos/nuevo"
                                onClick={closeMobile}
                                aria-label="Crear evento"
                            >
                                <Plus aria-hidden="true" />
                                <span className="@max-[64px]/sidebar:hidden">Crear evento</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <OrganizerDashboardNav />
            </SidebarContent>

            <SidebarFooter className="px-3 @max-[64px]/sidebar:px-[calc((var(--sidebar-width-icon)-2rem-1px)/2)]">
                <SidebarSeparator className="bg-sidebar-foreground/15 mx-0" />
                <SidebarMenu>
                    <SidebarMenuItem className="flex h-12 items-center">
                        <SidebarMenuButton
                            asChild
                            size="lg"
                            tooltip="Perfil de organizador"
                            className="bg-sidebar-accent/70 @max-[64px]/sidebar:justify-center @max-[64px]/sidebar:p-0!"
                        >
                            <Link
                                href="/organizador/perfil"
                                onClick={closeMobile}
                                aria-label={`Perfil de organizador: ${name}`}
                            >
                                <OrganizerAvatar
                                    name={name}
                                    logoUrl={logoUrl}
                                    className="size-6 @max-[64px]/sidebar:size-5"
                                />
                                <span className="flex min-w-0 flex-col text-left leading-tight @max-[64px]/sidebar:hidden">
                                    <span className="truncate font-medium">
                                        Perfil de organizador
                                    </span>
                                    <span className="text-sidebar-foreground/65 truncate text-xs">
                                        {name}
                                    </span>
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild tooltip="Ajustes de cuenta">
                            <Link
                                href="/cuenta/ajustes"
                                onClick={closeMobile}
                                aria-label="Ajustes de cuenta"
                            >
                                <Settings aria-hidden="true" />
                                <span className="@max-[64px]/sidebar:hidden">
                                    Ajustes de cuenta
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem className="border-sidebar-border mt-1 border-t pt-1">
                        <OrganizerLogoutButton />
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

function OrganizerHeader({ name, logoUrl }: { name: string; logoUrl: string | null }) {
    const { openMobile, setOpenMobile } = useSidebar();
    return (
        <header className="sticky top-0 z-10 grid h-16 grid-cols-[1fr_auto_1fr] items-center border-b border-neutral-200 bg-white/95 px-4 backdrop-blur sm:px-6">
            <SidebarTrigger
                aria-expanded={openMobile}
                className="col-start-1 row-start-1 size-11 justify-self-start motion-safe:active:scale-95 md:hidden"
            />
            <Link
                href="/organizador/resumen"
                onClick={() => setOpenMobile(false)}
                aria-label="Ir al dashboard de Meevent"
                className="col-start-2 row-start-1 md:hidden"
            >
                <MeeventLogo className="text-meevent-primary h-auto w-28" />
            </Link>
            <Link
                href="/organizador/perfil"
                aria-label="Mi perfil de organizador"
                className="col-start-3 row-start-1 flex size-11 items-center justify-center justify-self-end rounded-full transition-colors hover:bg-rose-50"
            >
                <OrganizerAvatar name={name} logoUrl={logoUrl} />
            </Link>
        </header>
    );
}

export function OrganizerPanelShell({
    name,
    logoUrl,
    children,
    defaultOpen,
}: {
    name: string;
    logoUrl: string | null;
    children: ReactNode;
    defaultOpen: boolean;
}) {
    return (
        <SidebarProvider
            defaultOpen={defaultOpen}
            style={{ "--sidebar-width": "14rem", "--sidebar-width-icon": "4rem" } as CSSProperties}
        >
            <OrganizerSidebar name={name} logoUrl={logoUrl} />
            <SidebarInset className="min-w-0 bg-[#fcfbfb] text-neutral-950">
                <OrganizerHeader name={name} logoUrl={logoUrl} />
                <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
