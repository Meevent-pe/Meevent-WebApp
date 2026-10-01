import { z } from "zod";
import { passwordSchema } from "./auth.schemas";

export const accountPasswordSchema = z
    .object({
        newPassword: passwordSchema,
        confirmPassword: z.string(),
        currentPassword: z.string().optional(),
        googleIdToken: z.string().optional(),
    })
    .refine((value) => value.newPassword === value.confirmPassword, {
        message: "Las contraseñas no coinciden",
        path: ["confirmPassword"],
    });

export const linkGoogleSchema = z.object({
    credential: z.string().min(1, "Confirma tu cuenta con Google"),
    currentPassword: z.string().min(1, "Ingresa tu contraseña actual"),
});
