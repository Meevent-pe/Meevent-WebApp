import type { NextConfig } from "next";

const legacyPages = [
    ["/login", "/iniciar-sesion"],
    ["/register", "/registro"],
    ["/forgot-password", "/recuperar-contrasena"],
    ["/reset-password", "/restablecer-contrasena"],
    ["/verify-email", "/verificar-correo"],
    ["/resend-verification", "/reenviar-verificacion"],
    ["/auth-preview", "/vista-previa-acceso"],
    ["/account/settings", "/cuenta/ajustes"],
    ["/account/check-in/:rest*", "/cuenta/ingreso/:rest*"],
    ["/account/tickets/:orderNumber/refunds", "/cuenta/entradas/:orderNumber/reembolsos"],
    ["/account/tickets", "/cuenta/entradas"],
    ["/organizer/dashboard", "/organizador/resumen"],
    ["/organizer/onboarding", "/organizador/activacion"],
    ["/organizer/profile", "/organizador/perfil"],
    ["/organizer/payout-settings", "/organizador/resultados/datos-de-abono"],
    ["/organizer/resultados", "/organizador/resultados"],
    ["/organizer/events/new", "/organizador/eventos/nuevo"],
    ["/organizer/events/:id/responses", "/organizador/eventos/:id/respuestas"],
    ["/organizer/events/:rest*", "/organizador/eventos/:rest*"],
    ["/events/:slug([a-z0-9-]+)/register", "/eventos/:slug/inscripcion"],
    ["/events/:slug([a-z0-9-]+)", "/eventos/:slug"],
    ["/checkout/:orderNumber/result", "/pago/:orderNumber/resultado"],
    ["/checkout/:orderNumber", "/pago/:orderNumber"],
] as const;

const nextConfig: NextConfig = {
    async redirects() {
        return legacyPages.map(([source, destination]) => ({
            source,
            destination,
            permanent: false,
        }));
    },
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "res.cloudinary.com",
                pathname: "/meevent/**",
            },
        ],
    },
};

export default nextConfig;
