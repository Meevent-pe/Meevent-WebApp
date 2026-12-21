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
import cardGridStyles from "./catalog-card-grid.module.css";

const desktopQuery = "(min-width: 64rem)";
const tabletQuery = "(min-width: 48rem)";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToColumns(update: () => void) {
    const media = [matchMedia(tabletQuery), matchMedia(desktopQuery)];
    media.forEach((query) => query.addEventListener("change", update));
    return () => media.forEach((query) => query.removeEventListener("change", update));
}

const isDesktop = () => matchMedia(desktopQuery).matches;
const getColumns = () => (isDesktop() ? 5 : matchMedia(tabletQuery).matches ? 3 : 2);
const serverColumns = () => 2;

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
    const columns = useSyncExternalStore(subscribeToColumns, getColumns, serverColumns);
    const cards = Children.toArray(children);
    const pageSize = (rows === 2 ? columns : Math.min(columns, 3)) * rows;
    const pages = Array.from({ length: Math.ceil(cards.length / pageSize) }, (_, index) =>
        cards.slice(index * pageSize, (index + 1) * pageSize)
    );

    return (
        <CatalogCarousel label={label} mode="pages" interval={interval}>
            {pages.map((page, index) => (
                <li
                    key={index}
                    className={cn(cardGridStyles.grid, rows === 1 && cardGridStyles.category)}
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
    const items = Children.toArray(children);
    const count = items.length;
    const hasOverflow = !edges.start || !edges.end;
    const paged = mode !== "strip";
    const banner = mode === "banner";
    const loopBanner = banner && count > 1;

    useEffect(() => {
        const list = viewport.current;
        if (!list) return;
        function update() {
            if (!list) return;
            const { scrollLeft, clientWidth, scrollWidth } = list;
            if (loopBanner && clientWidth && scrollLeft >= count * clientWidth - 1) {
                list.scrollTo({ left: 0, behavior: "instant" });
                setEdges({ start: true, end: false, index: 0 });
                return;
            }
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
    }, [count, paged, loopBanner]);

    function goToPage(index: number) {
        const list = viewport.current;
        if (!list) return;
        list.scrollTo({
            left: index * list.clientWidth,
            behavior: matchMedia(reducedMotionQuery).matches ? "instant" : "smooth",
        });
    }

    const advance = useCallback(
        (direction: number, loop = false) => {
            const list = viewport.current;
            const item = list?.firstElementChild;
            if (!list?.clientWidth || !item) return;
            const gap = Number.parseFloat(getComputedStyle(list).columnGap) || 0;
            const step = item.getBoundingClientRect().width + gap;
            const itemsPerView = Math.max(1, Math.floor((list.clientWidth + gap + 1) / step));
            const behavior = matchMedia(reducedMotionQuery).matches ? "instant" : "smooth";
            const atEnd = list.scrollWidth - list.clientWidth - list.scrollLeft <= 2;
            if (loop && atEnd)
                list.scrollTo({ left: 0, behavior: loopBanner ? "instant" : behavior });
            else list.scrollBy({ left: direction * step * itemsPerView, behavior });
        },
        [loopBanner]
    );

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
        "size-8 shrink-0 p-0",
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
                    ? items.map((page, index) =>
                          isValidElement<ComponentProps<"li">>(page)
                              ? cloneElement(page, { inert: edges.index !== index })
                              : page
                      )
                    : items}
                {loopBanner &&
                    (() => {
                        const first = items[0];
                        return isValidElement<ComponentProps<"li">>(first)
                            ? cloneElement(first, {
                                  key: "loop-first",
                                  inert: true,
                                  "aria-hidden": true,
                              })
                            : null;
                    })()}
            </ul>
            {hasOverflow && (
                <div
                    className={cn(
                        "z-10 flex items-center justify-center gap-1 rounded-lg",
                        banner
                            ? "absolute bottom-2 left-1/2 -translate-x-1/2 gap-0 rounded-full bg-[#291820]/50 px-1 text-white sm:bottom-4"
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
                        className={cn(controlClass, banner ? "hidden!" : paged && "max-lg:hidden!")}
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
                                    className="group grid h-7 w-6 place-items-center rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current"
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
                        className={cn(controlClass, banner ? "hidden!" : paged && "max-lg:hidden!")}
                    >
                        <ChevronRight
                            className={paged ? "size-3.5" : undefined}
                            aria-hidden="true"
                        />
                    </Button>
                    {interval && (
                        <Button
                            size="sm"
                            variant="ghost"
                            aria-controls={listId}
                            aria-label={(paused ? "Reanudar " : "Pausar ") + label.toLowerCase()}
                            onClick={() => setPaused(!paused)}
                            className={cn(
                                controlClass,
                                "ml-0.5 motion-reduce:hidden!",
                                banner ? "text-white" : "text-meevent-ink max-lg:hidden!"
                            )}
                        >
                            {paused ? (
                                <Play className="size-3.5" aria-hidden="true" />
                            ) : (
                                <Pause className="size-3.5" aria-hidden="true" />
                            )}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
