import "server-only";

import { backendRequest } from "@/shared/services/backend-client.server";
import {
    catalogFiltersSchema,
    catalogPageSchema,
    invitationSchema,
    invitationsSchema,
    settingsSchema,
    type EventVisibility,
} from "./contracts";
import { budgetCents, catalogParams, type CatalogQuery } from "./query";

// Keep the categories seeded by the database available during a staggered API rollout.
const seededCategories = [
    { slug: "musica", name: "Música" },
    { slug: "arte-y-cultura", name: "Arte y cultura" },
    { slug: "deportes", name: "Deportes" },
    { slug: "gastronomia", name: "Gastronomía" },
    { slug: "talleres-y-educacion", name: "Talleres y educación" },
    { slug: "negocios-y-tecnologia", name: "Negocios y tecnología" },
    { slug: "comunidad", name: "Comunidad" },
    { slug: "otros", name: "Otros" },
];

const catalogPageSize = 12;
const legacyCatalogBatchSize = 50;

async function catalogPage(params: URLSearchParams) {
    return catalogPageSchema.parse(await backendRequest(`/public/events?${params}`));
}

// Older API deployments ignore the new parameters. Filter their public cards before paginating.
async function legacyBudgetPage(params: URLSearchParams, page: number, min: number, max: number) {
    params.delete("minPriceCents");
    params.delete("maxPriceCents");
    async function request(index: number) {
        const batch = new URLSearchParams(params);
        batch.set("page", String(index));
        batch.set("size", String(legacyCatalogBatchSize));
        return catalogPage(batch);
    }
    const first = await request(0);
    const matches = first.content.filter(inBudget);
    for (let index = 1; index < Math.min(2001, first.page.totalPages); index += 4) {
        const pages = await Promise.all(
            Array.from(
                { length: Math.min(4, Math.min(2001, first.page.totalPages) - index) },
                (_, offset) => request(index + offset)
            )
        );
        for (const result of pages) matches.push(...result.content.filter(inBudget));
    }
    const start = page * catalogPageSize;
    return {
        content: matches.slice(start, start + catalogPageSize),
        page: {
            number: page,
            totalPages: Math.ceil(matches.length / catalogPageSize),
            totalElements: matches.length,
        },
    };

    function inBudget({ availability, priceFromCents }: (typeof first.content)[number]) {
        return (
            availability === "ON_SALE" &&
            priceFromCents !== null &&
            priceFromCents >= min &&
            priceFromCents <= max
        );
    }
}

export const catalogApi = {
    async sitemapPage(page: number) {
        return catalogPage(new URLSearchParams({ page: String(page), size: "50", sort: "SOONEST" }));
    },
    async list(query: CatalogQuery) {
        const params = catalogParams(query);
        params.delete("minPrice");
        params.delete("maxPrice");
        const min = query.minPrice ? budgetCents(query.minPrice) : undefined;
        const max = query.maxPrice ? budgetCents(query.maxPrice) : undefined;
        if (min !== undefined) params.set("minPriceCents", String(min));
        if (max !== undefined) params.set("maxPriceCents", String(max));
        params.set("size", String(catalogPageSize));
        const result = await catalogPage(params);
        if (result.supportsPriceRange || (min === undefined && max === undefined)) return result;
        return legacyBudgetPage(params, query.page, min ?? 0, max ?? Infinity);
    },
    async preview(query: CatalogQuery, size: number) {
        const params = catalogParams(query);
        params.set("size", String(size));
        return catalogPage(params);
    },
    async filters() {
        const filters = catalogFiltersSchema.parse(
            await backendRequest("/public/event-catalog/filters")
        );
        if (filters.categoriesComplete) return filters;

        const categories = new Map(
            [...seededCategories, ...filters.categories].map((category) => [
                category.slug,
                category,
            ])
        );
        return { ...filters, categories: [...categories.values()] };
    },
};

function eventDiscovery(
    token: string,
    eventId: number,
    path: string,
    method = "GET",
    body?: unknown
) {
    return backendRequest(`/organizer/events/${eventId}/${path}`, {
        method,
        body,
        headers: { Authorization: `Bearer ${token}` },
    });
}

const invitationPageSize = 10;
const invitationSearchPageSize = 50;

async function invitationPage(token: string, eventId: number, page: number, size: number) {
    return invitationsSchema.parse(
        await eventDiscovery(token, eventId, `invitations?page=${page}&size=${size}`)
    );
}

export const organizerDiscoveryApi = {
    async settings(token: string, eventId: number) {
        return settingsSchema.parse(await eventDiscovery(token, eventId, "visibility"));
    },
    async setVisibility(token: string, eventId: number, visibility: EventVisibility) {
        return settingsSchema.parse(
            await eventDiscovery(token, eventId, "visibility", "PUT", { visibility })
        );
    },
    async invitations(
        token: string,
        eventId: number,
        page: number,
        filters: { search: string; status: string }
    ) {
        const search = filters.search.toLowerCase();
        if (!search && !filters.status) {
            const result = await invitationPage(token, eventId, page, invitationPageSize);
            const lastPage = Math.max(0, result.page.totalPages - 1);
            return page > lastPage
                ? invitationPage(token, eventId, lastPage, invitationPageSize)
                : result;
        }

        // The API only paginates invitations. Search the full list on explicit filter submissions.
        const first = await invitationPage(token, eventId, 0, invitationSearchPageSize);
        const matches = new Map<number, (typeof first.content)[number]>();
        function collect(result: typeof first) {
            for (const invitation of result.content) {
                if (
                    invitation.email.toLowerCase().includes(search) &&
                    (!filters.status || invitation.deliveryStatus === filters.status)
                ) {
                    matches.set(invitation.id, invitation);
                }
            }
        }
        collect(first);
        const batchSize = 4;
        for (let offset = 1; offset < first.page.totalPages; offset += batchSize) {
            const batch = await Promise.all(
                Array.from(
                    { length: Math.min(batchSize, first.page.totalPages - offset) },
                    (_, index) =>
                        invitationPage(token, eventId, offset + index, invitationSearchPageSize)
                )
            );
            batch.forEach(collect);
        }

        const totalElements = matches.size;
        const totalPages = Math.ceil(totalElements / invitationPageSize);
        const number = Math.min(page, Math.max(0, totalPages - 1));
        const start = number * invitationPageSize;
        return {
            content: [...matches.values()].slice(start, start + invitationPageSize),
            page: { number, totalElements, totalPages },
        };
    },
    async invite(token: string, eventId: number, email: string) {
        return invitationSchema.parse(
            await eventDiscovery(token, eventId, "invitations", "PUT", { email })
        );
    },
    revoke(token: string, eventId: number, invitationId: number) {
        return eventDiscovery(token, eventId, `invitations/${invitationId}`, "DELETE");
    },
};
