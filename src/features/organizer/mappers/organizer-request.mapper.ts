import type { OrganizerOnboardingFormValues } from "@/features/organizer/schemas/organizer.schemas";
import type { OnboardOrganizerRequestDto } from "@/features/organizer/types/organizer-api.types";

export function toOnboardOrganizerRequestDto(
    values: OrganizerOnboardingFormValues
): OnboardOrganizerRequestDto {
    return {
        accepted_organizer_legal: values.acceptedOrganizerLegal,
        organizer_legal_version: values.organizerLegalVersion,
    };
}
