"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export function OrganizerScrollNav({
    label,
    activeKey,
    className,
    children,
}: {
    label: string;
    activeKey: string;
    className?: string;
    children: ReactNode;
}) {
    const navRef = useRef<HTMLElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const nav = navRef.current;
        const track = trackRef.current;
        const active = track?.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
        if (!nav || !track || !active) return;

        const alignActiveTab = () => {
            const overflow = track.offsetWidth > nav.clientWidth;
            // Give the last item enough room to reach the leading edge.
            const trailingSpace = overflow
                ? Math.max(
                      0,
                      nav.clientWidth - (track.lastElementChild?.getBoundingClientRect().width ?? 0)
                  )
                : 0;
            nav.style.paddingInlineEnd = `${trailingSpace}px`;
            nav.scrollLeft = overflow
                ? nav.scrollLeft +
                  active.getBoundingClientRect().left -
                  nav.getBoundingClientRect().left
                : 0;
        };
        alignActiveTab();
        const observer = new ResizeObserver(alignActiveTab);
        observer.observe(nav);
        observer.observe(track);
        return () => observer.disconnect();
    }, [activeKey]);

    return (
        <nav
            aria-label={label}
            ref={navRef}
            className={cn(
                "box-border max-w-full min-w-0 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                className
            )}
        >
            <div ref={trackRef} className="flex w-max items-center gap-x-1">
                {children}
            </div>
        </nav>
    );
}
