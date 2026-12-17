import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";

import "@/app/globals.css";
import styles from "./root.module.css";
import { siteOrigin } from "@/shared/lib/site-url";
import { CookieConsent } from "@/features/analytics/cookie-consent";

export const metadata: Metadata = {
    metadataBase: new URL(siteOrigin),
};

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
});

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
    preload: false,
});

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="es" className={styles.siteScrollbar}>
            <body
                data-clarity-mask="true"
                className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} font-inter antialiased`}
            >
                <a
                    href="#contenido-principal"
                    className="focus:ring-meevent-ink sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:rounded-md focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-neutral-950 focus:ring-2"
                >
                    Ir al contenido principal
                </a>
                {children}
                <CookieConsent />
            </body>
        </html>
    );
}
