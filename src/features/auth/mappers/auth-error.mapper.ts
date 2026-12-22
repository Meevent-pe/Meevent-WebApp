import { BackendApiError } from "@/shared/services/backend-client.server";
import type { ActionResult } from "@/shared/types/action-result.types";

const API_TO_FORM_FIELD: Record<string, string> = {
    full_name: "fullName",
    fullName: "fullName",
    birth_date: "birthDate",
    birthDate: "birthDate",
    city_id: "cityId",
    cityId: "cityId",
    country_code: "phoneNumber",
    countryCode: "phoneNumber",
    phone_number: "phoneNumber",
    phoneNumber: "phoneNumber",
    newPassword: "password",
    new_password: "newPassword",
    current_password: "currentPassword",
    accepted_legal: "acceptedLegal",
    legal_version: "legalVersion",
    accepted_organizer_legal: "acceptedOrganizerLegal",
    organizer_legal_version: "organizerLegalVersion",
};

export function mapAuthError(error: unknown, fallbackMessage: string): ActionResult {
    if (!(error instanceof BackendApiError) || error.status >= 500) {
        return {
            success: false,
            message: fallbackMessage,
            code: "CONNECTION_ERROR",
        };
    }

    const message =
        error.payload.code === "INVALID_CAPTCHA"
            ? "La verificación de seguridad caducó o no se completó. Intenta nuevamente."
            : error.status === 401 && error.payload.code !== "GOOGLE_PASSWORD_LOGIN_REQUIRED"
            ? "Las credenciales no son válidas o la cuenta aún no está verificada."
            : error.payload.message;

    const fieldErrors = error.payload.fieldErrors?.reduce<Record<string, string>>(
        (result, fieldError) => {
            const rawField = fieldError.field.replace(/^account\./, "");
            const field = API_TO_FORM_FIELD[rawField] ?? rawField;
            result[field] = fieldError.message;
            return result;
        },
        {}
    );

    return {
        success: false,
        message,
        code: error.payload.code,
        ...(error.retryAfterSeconds ? { retryAfterSeconds: error.retryAfterSeconds } : {}),
        ...(fieldErrors && Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
        ...(error.payload.traceId ? { traceId: error.payload.traceId } : {}),
    };
}
