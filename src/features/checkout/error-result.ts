import type { ApiErrorDto } from "@/shared/types/api-error.types";

export function checkoutFailure(payload: ApiErrorDto) {
    return {
        success: false as const,
        code: payload.code,
        message: payload.message,
        traceId: payload.traceId,
        fieldErrors: Object.fromEntries(
            (payload.fieldErrors ?? []).map((error) => [error.field, error.message])
        ),
    };
}
