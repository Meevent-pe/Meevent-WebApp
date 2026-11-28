import { formatISO, isValid, parseISO, subYears } from "date-fns";
import { z } from "zod";

const limaDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

function organizerBirthDateCutoff(years: number, now: Date) {
    const parts = limaDate.formatToParts(now);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((part) => part.type === type)?.value;
    const today = parseISO(`${get("year")}-${get("month")}-${get("day")}`);
    return formatISO(subYears(today, years), { representation: "date" });
}

export function latestOrganizerBirthDate(now = new Date()) {
    return organizerBirthDateCutoff(18, now);
}

export function earliestOrganizerBirthDate(now = new Date()) {
    return organizerBirthDateCutoff(100, now);
}

export const organizerOnboardingSchema = z.object({
    acceptedOrganizerLegal: z.boolean().refine(Boolean, "Acepta las condiciones de organizador"),
    organizerLegalVersion: z.string().min(1, "No se pudo cargar la versión legal"),
});

export const organizerProfileSchema = z.object({
    legalName: z.string().trim().min(1, "Ingresa el nombre legal").max(150),
    displayName: z.string().trim().min(1, "Ingresa el nombre público").max(120),
    dni: z.string().regex(/^\d{8}$/, "El DNI debe tener 8 dígitos"),
    birthDate: z.string().refine((value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        return (
            isValid(parseISO(value)) &&
            value >= earliestOrganizerBirthDate() &&
            value <= latestOrganizerBirthDate()
        );
    }, "Ingresa una fecha válida: debes tener entre 18 y 100 años"),
    contactPhone: z
        .string()
        .regex(/^\+[1-9]\d{7,14}$/, "Usa formato internacional, por ejemplo +51912345678"),
    ruc: z
        .string()
        .refine((value) => value === "" || /^\d{11}$/.test(value), "El RUC debe tener 11 dígitos"),
    bio: z.string().trim().max(1000, "Usa hasta 1000 caracteres."),
});
export type OrganizerOnboardingFormValues = z.input<typeof organizerOnboardingSchema>;
