"use server";

import { backendRequest, BackendApiError } from "@/shared/services/backend-client.server";
import { complaintReceiptSchema, complaintSchema, type ComplaintReceipt } from "./complaint-contract";

type ComplaintResult = { success: true; receipt: ComplaintReceipt } |
    { success: false; message: string };

export async function submitComplaint(input: unknown): Promise<ComplaintResult> {
    const request = complaintSchema.safeParse(input);
    if (!request.success) {
        return { success: false, message: "Revisa los datos de la hoja y completa la verificación de seguridad." };
    }
    try {
        const response = await backendRequest("/public/complaints", { method: "POST", body: request.data });
        return { success: true, receipt: complaintReceiptSchema.parse(response) };
    } catch (error) {
        if (error instanceof BackendApiError) {
            if (error.status === 429) {
                return { success: false, message: "Has hecho varias solicitudes. Espera unos minutos antes de volver a intentarlo." };
            }
            if (error.status === 400) {
                return { success: false, message: "Revisa los datos y vuelve a completar la verificación de seguridad." };
            }
        }
        return { success: false, message: "No pudimos confirmar el registro. Vuelve a intentarlo para recuperar o completar tu hoja." };
    }
}
