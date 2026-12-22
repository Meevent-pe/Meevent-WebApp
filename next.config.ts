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
const production = process.env.NODE_ENV === "production";
const enforceContentPolicy = production && process.env.MEEVENT_CSP_ENFORCE === "true";
const analyticsEnabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
const contentPolicyReport = [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "script-src 'self' 'unsafe-inline' https://accounts.google.com https://*.googleapis.com https://challenges.cloudflare.com https://static.micuentaweb.pe" +
        (analyticsEnabled ? " https://www.googletagmanager.com https://*.clarity.ms" : ""),
    "style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com https://static.micuentaweb.pe",
    "img-src 'self' data: blob: https://res.cloudinary.com https://*.googleapis.com https://*.gstatic.com https://*.googleusercontent.com https://static.micuentaweb.pe" +
        (analyticsEnabled ? " https://*.clarity.ms https://*.google-analytics.com" : ""),
    "font-src 'self' data: https://fonts.gstatic.com https://static.micuentaweb.pe",
    "frame-src 'self' https://accounts.google.com https://www.google.com https://challenges.cloudflare.com https://*.micuentaweb.pe",
    "connect-src 'self' https://accounts.google.com https://*.googleapis.com https://api.cloudinary.com https://challenges.cloudflare.com https://*.micuentaweb.pe" +
        (analyticsEnabled
            ? " https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.clarity.ms"
            : ""),
    "worker-src 'self' blob:",
    "form-action 'self'",
].join("; ");

function contentHeaders(ancestors = "'none'", restrictForm = false) {
    const base = documentPolicy.replace("frame-ancestors 'none'", `frame-ancestors ${ancestors}`);
    const full = `${contentPolicyReport}; frame-ancestors ${ancestors}`;
    return [
        {
            key: "Content-Security-Policy",
            value: enforceContentPolicy
                ? full + "; upgrade-insecure-requests"
                : base + (restrictForm ? "; form-action 'self'" : ""),
        },
        ...(production && !enforceContentPolicy
            ? [{ key: "Content-Security-Policy-Report-Only", value: full }]
            : []),
    ];
}

const nextConfig: NextConfig = {
    poweredByHeader: false,
    async redirects() {
        return [
            { source: "/sobre", destination: "/", permanent: true },
            ...legacyPages.map(([source, destination]) => ({
                source,
                destination,
                permanent:
                    source === "/events/:slug([a-z0-9-]+)" ||
                    source === "/events/:slug([a-z0-9-]+)/register",
            })),
        ];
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
                    ...contentHeaders(),
                    ...(process.env.VERCEL_ENV === "preview"
                        ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
                        : []),
                    ...(production
                        ? [
                              {
                                  key: "Strict-Transport-Security",
                                  value:
                                      "max-age=63072000" +
                                      (process.env.MEEVENT_HSTS_INCLUDE_SUBDOMAINS === "true"
                                          ? "; includeSubDomains"
                                          : ""),
                              },
                          ]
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
                    ...contentHeaders("'self'"),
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
                    ...contentHeaders("'none'", true),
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
