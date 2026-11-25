"use server";

import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/app/(landing)/_lib/firebase-admin";

export type FormState = {
    success: boolean;
    message: string;
    errors?: {
        name?: string[];
        email?: string[];
    };
};

const leadSchema = z.object({
    name: z
        .string()
        .trim()
        .min(3, "Ingresa al menos 3 caracteres.")
        .max(120, "Usa hasta 120 caracteres."),
    email: z
        .string()
        .trim()
        .toLowerCase()
        .max(254, "Usa hasta 254 caracteres.")
        .pipe(z.email("Introduce un correo electrónico válido.")),
});

const accepted: FormState = {
    success: true,
    message: "¡Registro exitoso! Te avisaremos pronto.",
};

export async function registerEarlyAccess(
    _prevState: FormState,
    formData: FormData
): Promise<FormState> {
    if (formData.get("companyWebsite")) return accepted;

    const parsed = leadSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
    });
    if (!parsed.success) {
        return {
            success: false,
            message: "Revisa los campos del formulario.",
            errors: z.flattenError(parsed.error).fieldErrors,
        };
    }

    try {
        if (!db) return { success: false, message: "Inténtalo nuevamente en unos momentos." };

        const { name, email } = parsed.data;
        const leads = db.collection("leads");
        const lead = leads.doc(createHash("sha256").update(email).digest("hex"));
        const counter = db.collection("stats").doc("leadsCounter");
        const added = await db.runTransaction(async (transaction) => {
            if ((await transaction.get(lead)).exists) return false;

            // Los registros creados antes del cambio usaban otro identificador.
            const existing = await transaction.get(leads.where("email", "==", email).limit(1));
            if (!existing.empty) return false;

            transaction.create(lead, { name, email, createdAt: FieldValue.serverTimestamp() });
            transaction.set(
                counter,
                { total: FieldValue.increment(1), lastUpdated: FieldValue.serverTimestamp() },
                { merge: true }
            );
            return true;
        });

        if (added) revalidatePath("/");
        return accepted;
    } catch {
        console.error("No se pudo registrar una solicitud de acceso anticipado.");

        return {
            success: false,
            message: "Error al registrar. Inténtalo más tarde.",
        };
    }
}
