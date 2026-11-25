import type { Metadata } from "next";

import { Toaster } from "@/shared/components/ui/sonner";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";

export const metadata: Metadata = {
    title: "Meevent – Descubre eventos confiables en Perú",
    description:
        "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
    metadataBase: new URL("https://www.meevent.com.pe"),
    openGraph: {
        title: "Meevent – Descubre eventos confiables en Perú",
        description:
            "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
        url: "https://www.meevent.com.pe",
        siteName: "Meevent",
        images: [
            {
                url: "/og/og-image.png",
                width: 1200,
                height: 630,
                alt: "Meevent – Descubre eventos confiables en Perú",
            },
        ],
        locale: "es_PE",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Meevent – Descubre eventos confiables en Perú",
        description:
            "Descubre próximos eventos en Perú, explora por categoría o ciudad y encuentra tus entradas.",
        images: ["/og/og-image.png"],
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
