"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
    Children,
    cloneElement,
    isValidElement,
    type ComponentProps,
    useCallback,
    useEffect,
    useId,
    useRef,
    useState,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

const desktopQuery = "(min-width: 64rem)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToDesktop(update: () => void) {
    const media = matchMedia(desktopQuery);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
}

const isDesktop = () => matchMedia(desktopQuery).matches;
const mobileOnServer = () => false;

export function CatalogCardCarousel({
    label,
    children,
    rows,
    interval,
}: {
    label: string;
    children: ReactNode;
    rows: 1 | 2;
    interval?: number;
}) {
    const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, mobileOnServer);
    const cards = Children.toArray(children);
    const pageSize = (desktop ? 4 : 2) * rows;
    const pages = Array.from({ length: Math.ceil(cards.length / pageSize) }, (_, index) =>
        cards.slice(index * pageSize, (index + 1) * pageSize)
    );

    return (
        <CatalogCarousel label={label} mode="pages" interval={interval}>
            {pages.map((page, index) => (
                <li
                    key={index}
                    className="grid grid-cols-2 content-start gap-3 sm:gap-4 lg:grid-cols-4"
                >
                    {page}
                </li>
            ))}
        </CatalogCarousel>
    );
}

export function CatalogCarousel({
    label,
    children,
    mode = "strip",
    interval,
}: {
    label: string;
    children: ReactNode;
    mode?: "banner" | "pages" | "strip";
    interval?: number;
}) {
    const listId = useId();
    const viewport = useRef<HTMLUListElement>(null);
    const carousel = useRef<HTMLDivElement>(null);
    const [edges, setEdges] = useState({ start: true, end: true, index: 0 });
    const [paused, setPaused] = useState(false);
    const count = Children.count(children);
    const hasOverflow = !edges.start || !edges.end;
    const paged = mode !== "strip";
    const banner = mode === "banner";

    useEffect(() => {
        const list = viewport.current;
        if (!list) return;
        function update() {
            if (!list) return;
            const { scrollLeft, clientWidth, scrollWidth } = list;
            const start = scrollLeft <= 2;
            const end = scrollWidth - clientWidth - scrollLeft <= 2;
            const index =
                paged && clientWidth
                    ? Math.max(0, Math.min(count - 1, Math.round(scrollLeft / clientWidth)))
                    : 0;
            setEdges((previous) =>
                previous.start === start && previous.end === end && previous.index === index
                    ? previous
                    : { start, end, index }
            );
        }
        const observer = new ResizeObserver(update);
        observer.observe(list);
        list.addEventListener("scroll", update, { passive: true });
        update();
        return () => {
            observer.disconnect();
            list.removeEventListener("scroll", update);
        };
    }, [count, paged]);

    function goToPage(index: number) {
        const list = viewport.current;
        if (!list) return;
        list.scrollTo({
            left: index * list.clientWidth,
            behavior: matchMedia(reducedMotionQuery).matches ? "instant" : "smooth",
        });
    }

    const advance = useCallback((direction: number, loop = false) => {
        const list = viewport.current;
        const item = list?.firstElementChild;
        if (!list?.clientWidth || !item) return;
        const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0;
        const step = item.getBoundingClientRect().width + gap;
        const itemsPerView = Math.max(1, Math.floor((list.clientWidth + gap + 1) / step));
        const behavior = matchMedia(reducedMotionQuery).matches ? "instant" : "smooth";
        const atEnd = list.scrollWidth - list.clientWidth - list.scrollLeft <= 2;
        if (loop && atEnd) list.scrollTo({ left: 0, behavior });
        else list.scrollBy({ left: direction * step * itemsPerView, behavior });
    }, []);

    useEffect(() => {
        if (!interval || !hasOverflow || paused) return;
        const reducedMotion = matchMedia(reducedMotionQuery);
        const canHover = matchMedia("(hover: hover)");
        const timer = window.setInterval(() => {
            const rail = carousel.current;
            if (
                !rail ||
                document.hidden ||
                reducedMotion.matches ||
                rail.querySelector(":focus-visible") ||
                (!banner && canHover.matches && rail.matches(":hover"))
            )
                return;
            const { top, bottom } = rail.getBoundingClientRect();
            if (bottom > 0 && top < window.innerHeight) advance(1, true);
        }, interval);
        return () => window.clearInterval(timer);
    }, [advance, banner, hasOverflow, interval, paused]);

    const controlClass = cn(
        "size-11 shrink-0 p-0",
        banner
            ? "text-white hover:bg-white/20 hover:text-white"
            : paged
              ? "text-meevent-ink hover:bg-rose-50"
              : "border border-[#ebdfe3] bg-white"
    );

    return (
        <div
            ref={carousel}
            className="relative min-w-0"
            onPointerDown={
                interval && paged
                    ? () => {
                          if (banner || !isDesktop()) setPaused(true);
                      }
                    : undefined
            }
        >
            <ul
                id={listId}
                ref={viewport}
                aria-label={label}
                className={cn(
                    "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&>li]:snap-start",
                    paged ? "[&>li]:w-full [&>li]:shrink-0" : "gap-3 py-1 sm:gap-4"
                )}
            >
                {paged
                    ? Children.map(children, (page, index) =>
                          isValidElement<ComponentProps<"li">>(page)
                              ? cloneElement(page, { inert: edges.index !== index })
                              : page
                      )
                    : children}
            </ul>
            {hasOverflow && (
                <div
                    className={cn(
                        "z-10 flex items-center justify-center gap-1 rounded-lg",
                        banner
                            ? "absolute bottom-1.5 left-1/2 -translate-x-1/2 gap-0 rounded-full bg-[#291820]/65 px-1 text-white sm:bottom-4"
                            : paged
                              ? "mt-3"
                              : "absolute right-2 bottom-full mb-2 bg-[#fbf8f9] p-0.5"
                    )}
                >
                    <Button
                        size="sm"
                        variant="ghost"
                        aria-label={label + " anterior"}
                        aria-controls={listId}
                        disabled={edges.start}
                        onClick={() => advance(-1)}
                        className={cn(controlClass, paged && "max-lg:hidden!")}
                    >
                        <ChevronLeft
                            className={paged ? "size-3.5" : undefined}
                            aria-hidden="true"
                        />
                    </Button>
                    {paged && (
                        <div className="flex flex-wrap items-center justify-center">
                            {Array.from({ length: count }, (_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    aria-label={
                                        (banner ? "Portada " : "Página ") +
                                        (index + 1) +
                                        " de " +
                                        count +
                                        " · " +
                                        label
                                    }
                                    aria-controls={listId}
                                    aria-current={index === edges.index ? "page" : undefined}
                                    onClick={() => goToPage(index)}
                                    className="group grid size-11 place-items-center rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
                                >
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "h-1 w-1.5 rounded-full group-aria-[current=page]:w-3.5 motion-safe:transition-[width,background-color] motion-safe:duration-200",
                                            banner
                                                ? "bg-white/65 group-aria-[current=page]:bg-[#f8c1cf]"
                                                : "group-aria-[current=page]:bg-meevent-ink bg-[#ab8d99]"
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                    <Button
                        size="sm"
                        variant="ghost"
                        aria-label={label + " siguiente"}
                        aria-controls={listId}
                        disabled={edges.end}
                        onClick={() => advance(1)}
                        className={cn(controlClass, paged && "max-lg:hidden!")}
                    >
                        <ChevronRight
                            className={paged ? "size-3.5" : undefined}
                            aria-hidden="true"
                        />
                    </Button>
                    {!banner && interval && (
                        <Button
                            size="sm"
                            variant="ghost"
                            aria-controls={listId}
                            aria-label={(paused ? "Reanudar " : "Pausar ") + label.toLowerCase()}
                            onClick={() => setPaused(!paused)}
                            className={cn(
                                controlClass,
                                "text-meevent-ink ml-0.5 motion-reduce:hidden! max-lg:hidden!"
                            )}
                        >
                            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
