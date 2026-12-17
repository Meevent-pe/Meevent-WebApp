"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/shared/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { Spinner } from "@/shared/components/ui/spinner";

export function EventRecordsFilters({
    path,
    search,
    status,
    options,
    label,
    section,
    fixedParams,
}: {
    path: string;
    search: string;
    status: string;
    options: Record<string, string>;
    label: string;
    section?: string;
    fixedParams?: Record<string, string>;
}) {
    const router = useRouter();
    const [query, setQuery] = useState(search);
    const [filter, setFilter] = useState(status);
    const [pending, startTransition] = useTransition();
    const input = useRef<HTMLInputElement>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const lastRequest = useRef({ search, status });

    useEffect(() => {
        function restoreFilters() {
            clearTimeout(timer.current);
            const params = new URLSearchParams(window.location.search);
            const search = (params.get("search") ?? "").trim().slice(0, 150);
            const state = params.get("status") ?? "";
            const status = Object.hasOwn(options, state) ? state : "";
            setQuery(search);
            setFilter(status);
            lastRequest.current = { search, status };
        }
        window.addEventListener("popstate", restoreFilters);
        return () => window.removeEventListener("popstate", restoreFilters);
    }, [options]);
    useEffect(() => () => clearTimeout(timer.current), []);

    function apply(search: string, status: string) {
        clearTimeout(timer.current);
        const normalized = search.trim();
        if (lastRequest.current.search === normalized && lastRequest.current.status === status)
            return;
        const params = new URLSearchParams(fixedParams);
        if (normalized) params.set("search", normalized);
        if (status) params.set("status", status);
        const queryString = params.toString();
        lastRequest.current = { search: normalized, status };
        startTransition(() =>
            router.replace(
                `${path}${queryString ? `?${queryString}` : ""}${section ? `#${section}` : ""}`,
                { scroll: false }
            )
        );
    }

    return (
        <form
            role="search"
            aria-label={section ? "Filtrar lista de puerta" : "Filtrar pedidos"}
            className={
                Object.keys(options).length
                    ? "grid items-center gap-3 @xl:grid-cols-[minmax(0,1fr)_minmax(11rem,14rem)]"
                    : undefined
            }
            onSubmit={(event) => {
                event.preventDefault();
                apply(query, filter);
            }}
        >
            <div className="relative min-w-0">
                <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-500"
                    aria-hidden="true"
                />
                <Input
                    ref={input}
                    type="search"
                    name="search"
                    aria-label={label}
                    value={query}
                    maxLength={150}
                    placeholder={label}
                    className="h-10 bg-white pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
                    onChange={(event) => {
                        const value = event.target.value;
                        setQuery(value);
                        clearTimeout(timer.current);
                        timer.current = setTimeout(() => apply(value, filter), 350);
                    }}
                />
                <div className="absolute inset-y-0 right-2 flex items-center">
                    {pending ? (
                        <Spinner className="mx-2 size-4 text-neutral-500" aria-hidden="true" />
                    ) : (
                        query && (
                            <button
                                type="button"
                                aria-label="Limpiar búsqueda"
                                className="focus-visible:ring-meevent-ink/40 grid size-8 place-items-center rounded-md text-neutral-600 hover:bg-neutral-100 focus-visible:ring-2"
                                onClick={() => {
                                    setQuery("");
                                    apply("", filter);
                                    input.current?.focus();
                                }}
                            >
                                <X className="size-4" aria-hidden="true" />
                            </button>
                        )
                    )}
                </div>
            </div>
            {Object.keys(options).length > 0 && (
                <Select
                    name="status"
                    value={filter || "all"}
                    onValueChange={(value) => {
                        const status = value === "all" ? "" : value;
                        setFilter(status);
                        apply(query, status);
                    }}
                >
                    <SelectTrigger
                        aria-label="Estado"
                        className="border-input focus-visible:ring-ring/50 h-10 rounded-md border bg-white px-3 text-sm focus-visible:ring-2"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Todos los estados</SelectItem>
                        {Object.entries(options).map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                                {label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
            <span role="status" className="sr-only">
                {pending ? "Actualizando resultados" : ""}
            </span>
        </form>
    );
}
