import { z } from "zod";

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
        const date = new Date(`${value}T12:00:00Z`);
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
            return false;
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Lima",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).formatToParts(new Date());
        const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
        const age =
            part("year") -
            date.getUTCFullYear() -
            (part("month") < date.getUTCMonth() + 1 ||
            (part("month") === date.getUTCMonth() + 1 && part("day") < date.getUTCDate())
                ? 1
                : 0);
        return age >= 18;
    }, "Ingresa una fecha válida: debes ser mayor de 18 años"),
    contactPhone: z
        .string()
        .regex(/^\+[1-9]\d{7,14}$/, "Usa formato internacional, por ejemplo +51912345678"),
    ruc: z
        .string()
        .refine((value) => value === "" || /^\d{11}$/.test(value), "El RUC debe tener 11 dígitos"),
    bio: z.string().trim(),
});
export type OrganizerOnboardingFormValues = z.input<typeof organizerOnboardingSchema>;
