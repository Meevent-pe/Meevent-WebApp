"use client";

import {
    ArrowLeft,
    ArrowUpRight,
    ChevronLeft,
    ChevronRight,
    House,
    Plus,
    ScanLine,
    Settings,
    Scale,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";

import {
    supportWhatsAppHref,
    supportWhatsAppNumber,
} from "@/features/organizer/lib/support-whatsapp";
import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";
import { legalLinks } from "@/features/legal/links";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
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
    const pathname = usePathname();
    const scanning = pathname === "/organizador/escanear";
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
                    <SidebarMenuItem className="flex h-12 items-center">
                        <SidebarMenuButton
                            asChild
                            isActive={scanning}
                            tooltip="Escanear QR"
                            className="text-meevent-ink hover:text-meevent-ink data-[active=true]:text-meevent-ink min-h-10 border border-rose-200 bg-rose-50/70 font-medium hover:bg-rose-100 data-[active=true]:bg-rose-100 @max-[64px]/sidebar:min-w-10 @max-[64px]/sidebar:justify-center @max-[64px]/sidebar:p-0!"
                        >
                            <Link
                                href="/organizador/escanear"
                                onClick={closeMobile}
                                aria-label="Escanear QR"
                                aria-current={scanning ? "page" : undefined}
                            >
                                <ScanLine aria-hidden="true" />
                                <span className="@max-[64px]/sidebar:hidden">Escanear QR</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
                <SidebarSeparator className="bg-sidebar-foreground/15 mx-3 my-1 w-auto self-stretch" />
                <OrganizerDashboardNav />
            </SidebarContent>

            <SidebarFooter className="px-3 @max-[64px]/sidebar:px-[calc((var(--sidebar-width-icon)-2rem-1px)/2)]">
                <SidebarSeparator className="bg-sidebar-foreground/15 mx-0" />
                <SidebarMenu>
                    <SidebarMenuItem className="flex h-12 items-center">
                        <SidebarMenuButton
                            asChild
                            size="lg"
                            tooltip="Contáctanos por WhatsApp"
                            className="text-meevent-ink hover:text-meevent-ink border border-rose-100 bg-rose-50/80 hover:bg-rose-100 @max-[64px]/sidebar:justify-center @max-[64px]/sidebar:p-0!"
                        >
                            <a
                                href={supportWhatsAppHref()}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Contactar a soporte de Meevent por WhatsApp"
                                aria-describedby="organizer-support-number"
                            >
                                <span className="grid size-6 shrink-0 place-items-center @max-[64px]/sidebar:size-5">
                                    <Image src="/ui/whatsapp.svg" alt="" width={16} height={16} />
                                </span>
                                <span className="flex min-w-0 flex-col text-left leading-tight @max-[64px]/sidebar:hidden">
                                    <span className="truncate font-medium">Contáctanos</span>
                                    <span
                                        id="organizer-support-number"
                                        className="truncate text-xs text-neutral-700 tabular-nums"
                                    >
                                        {supportWhatsAppNumber}
                                    </span>
                                </span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    <SidebarMenuItem className="flex h-12 items-center">
                        <SidebarMenuButton
                            asChild
                            size="lg"
                            isActive={pathname === "/organizador/perfil"}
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
                        <SidebarMenuButton
                            asChild
                            tooltip="Ajustes de cuenta"
                            isActive={pathname === "/organizador/ajustes"}
                        >
                            <Link
                                href="/organizador/ajustes"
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
                    <SidebarMenuItem>
                        <Popover>
                            <PopoverTrigger asChild>
                                <SidebarMenuButton tooltip="Legal" aria-label="Legal">
                                    <Scale aria-hidden="true" />
                                    <span className="@max-[64px]/sidebar:hidden">Legal</span>
                                </SidebarMenuButton>
                            </PopoverTrigger>
                            <PopoverContent side="top" align="start" sideOffset={8} aria-label="Documentos legales" className="w-64 p-2">
                                <nav aria-label="Documentos legales">
                                    {Object.values(legalLinks).map(({ href, label }) => (
                                        <Link key={href} href={href} onClick={closeMobile} className="hover:text-meevent-ink block rounded-md px-3 py-2 text-sm hover:bg-rose-50">
                                            {label}
                                        </Link>
                                    ))}
                                </nav>
                            </PopoverContent>
                        </Popover>
                    </SidebarMenuItem>
                    <SidebarMenuItem className="border-sidebar-border mt-1 border-t pt-1">
                        <OrganizerLogoutButton />
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}

const panelSections: Record<string, string> = {
    resumen: "Resumen",
    eventos: "Mis eventos",
    resultados: "Resultados",
    perfil: "Perfil de organizador",
    ajustes: "Ajustes de cuenta",
};

function OrganizerHeader() {
    const { openMobile, setOpenMobile } = useSidebar();
    const pathname = usePathname();
    const inEvent = /^\/organizador\/eventos\/\d+(?:\/|$)/.test(pathname);
    return (
        <header className="sticky top-0 z-10 grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center border-b border-neutral-200 bg-white/95 px-4 backdrop-blur sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-3">
            <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1 justify-self-start">
                <SidebarTrigger
                    aria-expanded={openMobile}
                    className={`${inEvent ? "size-9" : "size-11"} shrink-0 motion-safe:active:scale-95 md:hidden`}
                />
                {inEvent ? (
                    <Link
                        href="/organizador/eventos"
                        aria-label="Volver a Mis eventos"
                        className="hover:text-meevent-ink focus-visible:outline-meevent-ink inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span className="hidden md:inline">Mis eventos</span>
                    </Link>
                ) : (
                    <nav
                        aria-label="Ubicación en el panel"
                        className="hidden min-w-0 items-center gap-2 text-sm text-neutral-600 md:flex"
                    >
                        <Link
                            href="/organizador/resumen"
                            className="hover:text-meevent-ink focus-visible:outline-meevent-ink shrink-0 rounded-sm focus-visible:outline-2"
                        >
                            Panel de organizador
                        </Link>
                        {panelSections[pathname.split("/")[2]] && (
                            <>
                                <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
                                <span
                                    aria-current="page"
                                    className="truncate font-medium text-neutral-950"
                                >
                                    {panelSections[pathname.split("/")[2]]}
                                </span>
                            </>
                        )}
                    </nav>
                )}
            </div>
            <Link
                href="/organizador/resumen"
                onClick={() => setOpenMobile(false)}
                aria-label="Ir al dashboard de Meevent"
                className="col-start-2 row-start-1 md:hidden"
            >
                <MeeventLogo className="text-meevent-primary h-auto w-28" />
            </Link>
            <Link
                href="/"
                aria-label="Ir al inicio de Meevent"
                className="text-meevent-ink focus-visible:outline-meevent-ink col-start-3 row-start-1 inline-flex size-9 shrink-0 items-center justify-center gap-1.5 justify-self-end rounded-md text-sm font-medium whitespace-nowrap transition-colors hover:bg-rose-50 focus-visible:outline-2 md:col-start-2 md:w-auto md:px-2.5"
            >
                <House className="size-4 md:hidden" aria-hidden="true" />
                <span className="hidden md:inline">Ir a Meevent</span>
                <ArrowUpRight className="hidden size-3.5 md:block" aria-hidden="true" />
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
            <SidebarInset
                id="contenido-principal"
                tabIndex={-1}
                className="min-w-0 bg-[#fcfbfb] text-neutral-950"
            >
                <OrganizerHeader />
                <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
