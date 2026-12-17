export interface OnboardOrganizerRequestDto {
    accepted_organizer_legal: boolean;
    organizer_legal_version: string;
}

export interface UpdateOrganizerProfileDto {
    legalName?: string;
    displayName?: string;
    dni?: string;
    birthDate?: string;
    contactPhone?: string;
    ruc?: string;
    bio?: string;
}
