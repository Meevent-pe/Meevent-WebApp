"use client";

import Link from "next/link";
import { ChevronDown, LayoutGrid, MapPin, Search, SlidersHorizontal, Ticket } from "lucide-react";
import { useState } from "react";

import type { CatalogFilters } from "@/features/events/catalog/contracts";
import { groupCatalogCategories } from "@/features/events/catalog/category-navigation";
import type { CatalogQuery } from "@/features/events/catalog/query";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { DatePicker } from "@/shared/components/ui/date-picker";
import { Input } from "@/shared/components/ui/input";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { cn } from "@/shared/lib/utils";

const field =
    "min-h-11 w-full rounded-lg border border-[#eadfe3] bg-[#fcf9fa] text-base shadow-none focus-visible:border-meevent-ink focus-visible:ring-meevent-ink/15 sm:text-sm";
const label = "grid min-w-0 gap-1.5 text-xs font-semibold text-[#3a2831]";
const icon = "text-meevent-ink size-4 shrink-0";

export function CatalogFilterForm({
    filters,
    query,
    compactOnMobile = false,
}: {
    filters: CatalogFilters;
    query: CatalogQuery;
    compactOnMobile?: boolean;
}) {
    const [from, setFrom] = useState(query.from ?? "");
    const [to, setTo] = useState(query.to ?? "");
    const [minPrice, setMinPrice] = useState(query.minPrice ?? "");
    const [maxPrice, setMaxPrice] = useState(query.maxPrice ?? (query.price === "FREE" ? "0" : ""));
    const [expanded, setExpanded] = useState(Boolean(from || to || minPrice || maxPrice));
    const mobileSelectClass = compactOnMobile
        ? expanded
            ? "max-sm:col-span-full"
            : "max-sm:hidden"
        : undefined;
    const cities = filters.cities.map(({ id, name }) => ({ value: String(id), name }));
    const categories = groupCatalogCategories(filters.categories);

    return (
        <form
            id="busqueda-catalogo"
            action="/#resultados"
            method="get"
            role="search"
            aria-label="Buscar en el catálogo"
            className={cn(
                "min-w-0 rounded-lg border border-[#ebdfe3] bg-white p-3.5 text-[#291820] shadow-[0_8px_25px_#2918200c] sm:p-4 lg:px-5",
                compactOnMobile && "max-sm:p-2.5"
            )}
        >
            <div
                className={cn(
                    "grid items-end gap-3 min-[440px]:grid-cols-2 md:grid-cols-[minmax(11rem,1.65fr)_minmax(8rem,1fr)_minmax(8rem,1fr)_auto]",
                    compactOnMobile && "max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-2"
                )}
            >
                <label
                    className={cn(
                        label,
                        "col-span-full md:col-span-1",
                        compactOnMobile && "max-sm:col-span-1"
                    )}
                >
                    <span className={cn(compactOnMobile && "max-sm:sr-only")}>Buscar eventos</span>
                    <span className="relative">
                        <Search
                            className={cn(
                                icon,
                                "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                            )}
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            name="q"
                            defaultValue={query.q}
                            maxLength={120}
                            placeholder="Evento, organizador o lugar"
                            className={cn(
                                field,
                                "pl-9 font-normal",
                                compactOnMobile && "max-sm:min-h-10"
                            )}
                        />
                    </span>
                </label>
                {compactOnMobile && (
                    <>
                        <Button
                            type="submit"
                            aria-label="Buscar eventos"
                            className="bg-meevent-ink hover:bg-meevent-ink/90 size-10 p-0 sm:hidden"
                        >
                            <Search className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            aria-expanded={expanded}
                            onClick={() => setExpanded(!expanded)}
                            className="text-meevent-ink col-span-full h-8 gap-1.5 justify-self-start px-1.5 text-xs sm:hidden"
                        >
                            <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                            Filtros
                            <ChevronDown
                                className={cn("size-3", expanded && "rotate-180")}
                                aria-hidden="true"
                            />
                        </Button>
                    </>
                )}
                <CatalogSelect
                    name="cityId"
                    className={mobileSelectClass}
                    title="Ciudad"
                    all="Todas las ciudades"
                    value={query.cityId}
                    options={cities}
                    icon={<MapPin className={icon} aria-hidden="true" />}
                />
                <CatalogSelect
                    name="category"
                    className={mobileSelectClass}
                    title="Categoría"
                    all="Todas las categorías"
                    value={query.category}
                    options={categories.primary.map(({ slug, name }) => ({ value: slug, name }))}
                    secondaryOptions={categories.secondary.map(({ slug, name }) => ({
                        value: slug,
                        name: slug === "otros" ? "Otros eventos" : name,
                    }))}
                    icon={<LayoutGrid className={icon} aria-hidden="true" />}
                />
                <Button
                    type="submit"
                    className={cn(
                        "bg-meevent-ink hover:bg-meevent-ink/90 col-span-full h-11 px-5 md:col-span-1",
                        compactOnMobile && "max-sm:hidden!"
                    )}
                >
                    Buscar
                </Button>
            </div>
            <input type="hidden" name="from" value={from} />
            <input type="hidden" name="to" value={to} />
            <input type="hidden" name="minPrice" value={minPrice} />
            <input type="hidden" name="maxPrice" value={maxPrice} />
            <Accordion
                type="single"
                collapsible
                value={expanded ? "filtros" : ""}
                onValueChange={(value) => setExpanded(value === "filtros")}
                className={cn("mt-2", compactOnMobile && !expanded && "max-sm:hidden")}
            >
                <AccordionItem value="filtros" className="border-0">
                    <AccordionTrigger
                        className={cn(
                            "text-meevent-ink w-fit items-center gap-2 rounded-md px-2 py-2.5 text-sm font-medium hover:bg-rose-50 hover:no-underline",
                            compactOnMobile && "max-sm:hidden!"
                        )}
                    >
                        <SlidersHorizontal className={icon} aria-hidden="true" /> Más filtros
                    </AccordionTrigger>
                    <AccordionContent className="border-t border-[#efdee4] pt-3 pb-0">
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <div className={label}>
                                <label htmlFor="catalog-date-from">Fecha desde</label>
                                <DatePicker
                                    id="catalog-date-from"
                                    label="Fecha desde"
                                    value={from}
                                    onChange={setFrom}
                                    max={to || undefined}
                                    className={field}
                                />
                            </div>
                            <div className={label}>
                                <label htmlFor="catalog-date-to">Fecha hasta</label>
                                <DatePicker
                                    id="catalog-date-to"
                                    label="Fecha hasta"
                                    value={to}
                                    onChange={setTo}
                                    min={from || undefined}
                                    className={field}
                                />
                            </div>
                            <PriceInput
                                title="Precio mínimo"
                                value={minPrice}
                                onChange={setMinPrice}
                            />
                            <PriceInput
                                title="Precio máximo"
                                value={maxPrice}
                                onChange={setMaxPrice}
                            />
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Button type="submit" variant="outline">
                                Aplicar filtros
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                className="text-meevent-ink"
                                onClick={() => {
                                    setMinPrice("");
                                    setMaxPrice("0");
                                }}
                            >
                                <Ticket className={icon} aria-hidden="true" /> Eventos gratuitos
                            </Button>
                            <Link
                                href="/"
                                className="px-2 text-sm text-neutral-600 hover:underline"
                            >
                                Limpiar
                            </Link>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </form>
    );
}

function PriceInput({
    title,
    value,
    onChange,
}: {
    title: string;
    value: string;
    onChange(value: string): void;
}) {
    return (
        <label className={label}>
            {title}
            <span className="relative">
                <span
                    aria-hidden="true"
                    className="text-meevent-ink pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium"
                >
                    S/
                </span>
                <Input
                    inputMode="decimal"
                    maxLength={9}
                    placeholder="Sin límite"
                    value={value}
                    onChange={(event) => {
                        const next = event.target.value;
                        if (/^\d{0,6}(?:[.,]\d{0,2})?$/.test(next))
                            onChange(/^[.,]/.test(next) ? "0" + next : next);
                    }}
                    onBlur={() => onChange(value.replace(/[.,]$/, ""))}
                    className={cn(field, "pl-9 font-normal tabular-nums")}
                />
            </span>
        </label>
    );
}

function CatalogSelect({
    name,
    title,
    all,
    value,
    options,
    secondaryOptions = [],
    icon: graphic,
    className,
}: {
    name: string;
    title: string;
    all: string;
    value?: string;
    options: { value: string; name: string }[];
    secondaryOptions?: { value: string; name: string }[];
    icon: React.ReactNode;
    className?: string;
}) {
    const [selected, setSelected] = useState(value ?? "all");
    return (
        <div className={cn(label, className)}>
            <label htmlFor={`catalog-${name}`}>{title}</label>
            <input type="hidden" name={name} value={selected === "all" ? "" : selected} />
            <Select value={selected} onValueChange={setSelected}>
                <SelectTrigger
                    id={`catalog-${name}`}
                    className={cn(
                        field,
                        "min-w-0 justify-start gap-2.5 px-3 font-normal [&>span]:min-w-0 [&>svg:last-child]:ml-auto"
                    )}
                >
                    {graphic}
                    <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                    <SelectItem value="all">{all}</SelectItem>
                    {value &&
                        ![...options, ...secondaryOptions].some(
                            (option) => option.value === value
                        ) && <SelectItem value={value}>Selección actual</SelectItem>}
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.name}
                        </SelectItem>
                    ))}
                    {secondaryOptions.length > 0 && (
                        <SelectGroup>
                            <SelectLabel>Otros</SelectLabel>
                            {secondaryOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.name}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    )}
                </SelectContent>
            </Select>
        </div>
    );
}
