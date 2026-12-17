import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { eventSlugSchema } from "@/features/events/catalog/contracts";
import { indexableLegalPaths } from "@/features/legal/legal-page";
import { siteUrl } from "@/shared/lib/site-url";

const readEventPaths = unstable_cache(async () => {
    const paths = new Set<string>();
    const first = await catalogApi.sitemapPage(0);
    for (const event of first.content) {
        if (eventSlugSchema.safeParse(event.slug).success) paths.add("/eventos/" + event.slug);
    }
    const totalPages = Math.min(first.page.totalPages, 998);
    for (let start = 1; start < totalPages; start += 4) {
        const pages = await Promise.all(
            Array.from({ length: Math.min(4, totalPages - start) }, (_, offset) =>
                catalogApi.sitemapPage(start + offset)
            )
        );
        for (const page of pages) {
            for (const event of page.content) {
                if (eventSlugSchema.safeParse(event.slug).success) paths.add("/eventos/" + event.slug);
            }
        }
    }
    return [...paths];
}, ["public-event-sitemap"], { revalidate: 300 });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    if (process.env.VERCEL_ENV === "preview") return [];
    await connection();
    // Cache only complete catalog reads. A partial refresh must not replace the last valid snapshot.
    const events = await readEventPaths();
    return ["/", "/ayuda", "/libro-de-reclamaciones", ...indexableLegalPaths, ...events]
        .map((path) => ({ url: siteUrl(path) }));
}
