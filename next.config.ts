import type { NextConfig } from "next";

const legacyPages = [
    ["/login", "/iniciar-sesion"],
    ["/register", "/registro"],
    ["/forgot-password", "/recuperar-contrasena"],
    ["/resend-verification", "/reenviar-verificacion"],
    ["/auth-preview", "/vista-previa-acceso"],
    ["/account/settings", "/cuenta/ajustes"],
    ["/account/check-in/:rest*", "/cuenta/ingreso/:rest*"],
    ["/account/tickets/:orderNumber/refunds", "/cuenta/entradas/:orderNumber/reembolsos"],
    ["/account/tickets", "/cuenta/entradas"],
    ["/organizer/dashboard", "/organizador/resumen"],
    ["/organizer/onboarding", "/organizador/activacion"],
    ["/organizer/profile", "/organizador/perfil"],
    ["/organizer/payout-settings", "/organizador/resultados?cuenta=1"],
    ["/organizador/resultados/datos-de-abono", "/organizador/resultados?cuenta=1"],
    ["/organizer/resultados", "/organizador/resultados"],
    ["/organizer/events/new", "/organizador/eventos/nuevo"],
    [
        "/organizer/events/:id/responses",
        "/organizador/eventos/:id/resultados#respuestas-del-formulario",
    ],
    ["/organizer/events/:rest*", "/organizador/eventos/:rest*"],
    [
        "/organizador/eventos/:id/ventas-externas/:rest*",
        "/organizador/eventos/:id/pedidos/ventas-externas/:rest*",
    ],
    [
        "/organizador/eventos/:id/respuestas",
        "/organizador/eventos/:id/resultados#respuestas-del-formulario",
    ],
    [
        "/organizador/eventos/:id/pedidos/respuestas",
        "/organizador/eventos/:id/resultados#respuestas-del-formulario",
    ],
    ["/events/:slug([a-z0-9-]+)/register", "/eventos/:slug/inscripcion"],
    ["/events/:slug([a-z0-9-]+)", "/eventos/:slug"],
    ["/checkout/:orderNumber/result", "/pago/:orderNumber/resultado"],
    ["/checkout/:orderNumber", "/pago/:orderNumber"],
] as const;

const sensitiveHeaders = [
    { key: "Cache-Control", value: "private, no-store" },
    { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const documentPolicy = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'";

const nextConfig: NextConfig = {
    poweredByHeader: false,
    async redirects() {
        return legacyPages.map(([source, destination]) => ({
            source,
            destination,
            permanent: false,
        }));
    },
    async headers() {
        return [
            {
                source: "/:path*",
                headers: [
                    { key: "X-Content-Type-Options", value: "nosniff" },
                    { key: "X-Frame-Options", value: "DENY" },
                    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
                    {
                        key: "Permissions-Policy",
                        value: "camera=(self), microphone=(), geolocation=()",
                    },
                    { key: "Content-Security-Policy", value: documentPolicy },
                    ...(process.env.NODE_ENV === "production"
                        ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
                        : []),
                ],
            },
            ...[
                "/cuenta/:path*",
                "/organizador/:path*",
                "/pago/:path*",
                "/eventos/:slug/inscripcion",
            ].map((source) => ({
                source,
                headers: sensitiveHeaders,
            })),
            {
                source: "/previsualizacion/eventos/:id",
                headers: [
                    ...sensitiveHeaders,
                    { key: "X-Frame-Options", value: "SAMEORIGIN" },
                    {
                        key: "Content-Security-Policy",
                        value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
                    },
                ],
            },
            ...[
                "/pedidos/verificar",
                "/orders/verify",
                "/restablecer-contrasena",
                "/verificar-correo",
                "/reset-password",
                "/verify-email",
            ].map((source) => ({
                source,
                headers: [
                    ...sensitiveHeaders,
                    { key: "Referrer-Policy", value: "no-referrer" },
                    {
                        key: "Content-Security-Policy",
                        value: documentPolicy + "; form-action 'self'",
                    },
                ],
            })),
        ];
    },
    images: {
        maximumRedirects: 0,
        remotePatterns: [
            {
                protocol: "https",
                hostname: "res.cloudinary.com",
                pathname: "/meevent/image/upload/**",
            },
        ],
    },
};

export default nextConfig;
