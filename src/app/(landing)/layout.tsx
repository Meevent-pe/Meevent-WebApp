import type { Metadata } from "next";

import { Toaster } from "@/shared/components/ui/sonner";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";
import { catalogSocialImage } from "@/shared/lib/social-image";

export const metadata: Metadata = {
    title: "Meevent – Descubre eventos confiables en Perú",
    description:
        "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
    openGraph: {
        title: "Meevent – Descubre eventos confiables en Perú",
        description:
            "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
        siteName: "Meevent",
        images: [catalogSocialImage],
        locale: "es_PE",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Meevent – Descubre eventos confiables en Perú",
        description:
            "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
        images: [catalogSocialImage],
    },
};

export default function LandingLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <>
            {children}
            <AttendeeFooter />
            <Toaster position="top-center" />
        </>
    );
}
