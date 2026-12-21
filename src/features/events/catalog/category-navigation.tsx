import Link from "next/link";
import {
    BriefcaseBusiness,
    Camera,
    Compass,
    Dumbbell,
    Ellipsis,
    FlaskConical,
    Gamepad2,
    GraduationCap,
    HandHeart,
    HeartPulse,
    Laugh,
    MicVocal,
    PartyPopper,
    Shirt,
    Store,
    Tent,
    Theater,
    UsersRound,
    Utensils,
    type LucideIcon,
} from "lucide-react";

import { PopoverClose } from "@/shared/components/ui/popover";
import { cn } from "@/shared/lib/utils";
import type { CatalogFilters } from "./contracts";

type Category = CatalogFilters["categories"][number];

const primarySlugs = [
    "musica",
    "arte-y-cultura",
    "deportes",
    "gastronomia",
    "talleres-y-educacion",
    "negocios-y-tecnologia",
    "comunidad",
];

export function groupCatalogCategories(categories: Category[]) {
    const bySlug = new Map(categories.map((category) => [category.slug, category]));
    const primary = primarySlugs.flatMap((slug) => {
        const category = bySlug.get(slug);
        return category ? [category] : [];
    });
    const secondary = categories
        .filter(({ slug }) => !primarySlugs.includes(slug))
        .sort((a, b) => {
            if (a.slug === "otros") return 1;
            if (b.slug === "otros") return -1;
            return a.name.localeCompare(b.name, "es");
        });
    return { primary, secondary };
}

const categoryStyles: Record<string, { icon: LucideIcon; colors: string }> = {
    "": { icon: Compass, colors: "bg-[#fbe2e8] text-meevent-ink" },
    musica: { icon: MicVocal, colors: "bg-[#fce5eb] text-[#a52549]" },
    "arte-y-cultura": { icon: Theater, colors: "bg-[#f1e8fd] text-[#694098]" },
    deportes: { icon: Dumbbell, colors: "bg-[#e8f3e9] text-[#326048]" },
    gastronomia: { icon: Utensils, colors: "bg-[#fbecdb] text-[#935017]" },
    "talleres-y-educacion": { icon: GraduationCap, colors: "bg-[#e8effb] text-[#375a8e]" },
    "negocios-y-tecnologia": { icon: BriefcaseBusiness, colors: "bg-[#eae9fb] text-[#534a94]" },
    comunidad: { icon: UsersRound, colors: "bg-[#fbe6df] text-[#984831]" },
    "teatro-y-danza": { icon: Theater, colors: "bg-[#f1e8fd] text-[#694098]" },
    "cine-y-fotografia": { icon: Camera, colors: "bg-[#e8effb] text-[#375a8e]" },
    comedia: { icon: Laugh, colors: "bg-[#fbecdb] text-[#935017]" },
    festivales: { icon: Tent, colors: "bg-[#fce5eb] text-[#a52549]" },
    "fiestas-y-vida-nocturna": { icon: PartyPopper, colors: "bg-[#f1e8fd] text-[#694098]" },
    "ferias-y-exposiciones": { icon: Store, colors: "bg-[#fbecdb] text-[#935017]" },
    "salud-y-bienestar": { icon: HeartPulse, colors: "bg-[#e8f3e9] text-[#326048]" },
    "familia-y-ninos": { icon: UsersRound, colors: "bg-[#fbe6df] text-[#984831]" },
    "viajes-y-aventura": { icon: Compass, colors: "bg-[#e8f3e9] text-[#326048]" },
    "ciencia-y-innovacion": { icon: FlaskConical, colors: "bg-[#e8effb] text-[#375a8e]" },
    "videojuegos-y-esports": { icon: Gamepad2, colors: "bg-[#eae9fb] text-[#534a94]" },
    "moda-y-diseno": { icon: Shirt, colors: "bg-[#fce5eb] text-[#a52549]" },
    "voluntariado-y-causas": { icon: HandHeart, colors: "bg-[#fbe6df] text-[#984831]" },
    otros: { icon: Ellipsis, colors: "bg-[#f3edf0] text-[#64515a]" },
};

export function categoryPresentation(slug: string) {
    return categoryStyles[slug] ?? categoryStyles.otros;
}

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
    const { icon: Icon, colors } = categoryPresentation(slug);
    return (
        <span
            className={cn("grid size-8 shrink-0 place-items-center rounded-lg", colors, className)}
        >
            <Icon className="size-4" aria-hidden="true" />
        </span>
    );
}

export function CategoryNavigationLinks({ categories }: { categories: Category[] }) {
    return (
        <ul className="space-y-0.5">
            {categories.map(({ slug, name }) => (
                <li key={slug}>
                    <PopoverClose asChild>
                        <Link
                            href={`/?${new URLSearchParams({ category: slug })}#resultados`}
                            prefetch={false}
                            className="focus-visible:outline-meevent-ink flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-rose-50"
                        >
                            <CategoryIcon slug={slug} />
                            <span>{slug === "otros" ? "Otros eventos" : name}</span>
                        </Link>
                    </PopoverClose>
                </li>
            ))}
        </ul>
    );
}
