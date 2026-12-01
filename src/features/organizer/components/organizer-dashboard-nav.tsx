"use client";

import { CalendarDays, ChartNoAxesColumn, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
    SidebarGroup,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    useSidebar,
} from "@/shared/components/ui/sidebar";

const navigationItems = [
    { href: "/organizador/resumen", label: "Resumen", icon: LayoutDashboard },
    { href: "/organizador/eventos", label: "Mis eventos", icon: CalendarDays },
    { href: "/organizador/resultados", label: "Resultados", icon: ChartNoAxesColumn },
] as const;

export function OrganizerDashboardNav() {
    const pathname = usePathname();
    const { setOpenMobile } = useSidebar();

    return (
        <nav aria-label="Navegación del organizador">
            <SidebarGroup className="px-3 @max-[64px]/sidebar:px-[calc((var(--sidebar-width-icon)-2rem-1px)/2)]">
                <SidebarMenu>
                    {navigationItems.map(({ href, label, icon: Icon }) => {
                        const isResults = href === "/organizador/resultados";
                        const active = pathname === href || pathname.startsWith(href + "/");
                        return (
                            <SidebarMenuItem key={href}>
                                {isResults && (
                                    <SidebarSeparator className="bg-sidebar-foreground/15 mx-0 my-1" />
                                )}
                                <div className="flex h-11 items-center">
                                    <SidebarMenuButton
                                        asChild
                                        tooltip={label}
                                        isActive={active}
                                        className="data-[active=true]:bg-meevent-primary/10 data-[active=true]:text-meevent-ink h-11"
                                    >
                                        <Link
                                            href={href}
                                            onClick={() => setOpenMobile(false)}
                                            aria-label={label}
                                            aria-current={pathname === href ? "page" : undefined}
                                        >
                                            <Icon aria-hidden="true" />
                                            <span className="@max-[64px]/sidebar:hidden">
                                                {label}
                                            </span>
                                        </Link>
                                    </SidebarMenuButton>
                                </div>
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroup>
        </nav>
    );
}
