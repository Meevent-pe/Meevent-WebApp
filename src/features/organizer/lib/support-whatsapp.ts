export const supportWhatsAppNumber = "+51 960 273 439";

export function supportWhatsAppHref(
    message = "Hola, equipo de Meevent. Necesito ayuda con el panel de organizador."
) {
    return `https://wa.me/${supportWhatsAppNumber.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
