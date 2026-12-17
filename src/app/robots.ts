import type { MetadataRoute } from "next";
import { siteUrl } from "@/shared/lib/site-url";

export default function robots(): MetadataRoute.Robots {
    if (process.env.VERCEL_ENV === "preview") {
        return { rules: { userAgent: "*", disallow: "/" } };
    }
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/", "/organizador/", "/cuenta/", "/pago/", "/pedidos/", "/previsualizacion/", "/vista-previa-acceso"],
        },
        sitemap: siteUrl("/sitemap.xml"),
    };
}
