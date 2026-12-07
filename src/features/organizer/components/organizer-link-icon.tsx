"use client";

import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";
import { Spinner } from "@/shared/components/ui/spinner";

export function OrganizerLinkIcon({ children }: { children: ReactNode }) {
    const { pending } = useLinkStatus();
    return pending ? <Spinner aria-label="Cargando sección" className="shrink-0" /> : children;
}
