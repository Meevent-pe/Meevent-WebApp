export const legalLinks = {
    general: { href: "/terminos-y-condiciones", label: "Términos y condiciones" },
    organizadores: {
        href: "/terminos-y-condiciones/organizadores",
        label: "Condiciones para organizadores",
    },
    privacidad: { href: "/politica-de-privacidad", label: "Política de privacidad" },
    cookies: { href: "/politica-de-cookies", label: "Política de cookies" },
} as const;

export type LegalDocumentId = keyof typeof legalLinks;
