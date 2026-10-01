import { z } from "zod";

export const organizerProfileDtoSchema = z.object({
    id: z.number().int().positive(),
    legalName: z.string().nullable(),
    displayName: z.string().nullable(),
    ruc: z.string().nullable(),
    contactPhone: z.string().nullable(),
    bio: z.string().nullable(),
    logoUrl: z.string().nullable(),
    verified: z.boolean(),
    createdAt: z.string().min(1),
    dni: z.string().nullable(),
    birthDate: z.string().nullable(),
    profileComplete: z.boolean(),
    missingFields: z.array(z.string()),
});

export type OrganizerProfileDto = z.infer<typeof organizerProfileDtoSchema>;
