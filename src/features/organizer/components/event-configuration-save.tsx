"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { setEventVisibility } from "@/features/events/catalog/discovery.actions";
import type { EventVisibility } from "@/features/events/catalog/contracts";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { cn } from "@/shared/lib/utils";

interface SaveState {
    dirty: boolean;
    pending: boolean;
}

const SaveContext = createContext<{
    details: SaveState;
    setDetails(state: SaveState): void;
    visibility: EventVisibility | null;
    savedVisibility: EventVisibility | null;
    setVisibility(value: EventVisibility | null): void;
    savingVisibility: boolean;
    saveVisibility(detailsSaved?: boolean): Promise<void>;
} | null>(null);

export function EventConfigurationSave({
    eventId,
    serverVisibility,
    children,
}: {
    eventId: number;
    serverVisibility: EventVisibility | null;
    children: ReactNode;
}) {
    const [details, setDetails] = useState<SaveState>({ dirty: false, pending: false });
    const [visibilityState, setVisibilityState] = useState({
        server: serverVisibility,
        draft: null as EventVisibility | null,
        confirmed: null as EventVisibility | null,
    });
    const [savingVisibility, setSavingVisibility] = useState(false);
    const inFlight = useRef(false);

    if (visibilityState.server !== serverVisibility) {
        setVisibilityState({
            server: serverVisibility,
            draft: visibilityState.draft === serverVisibility ? null : visibilityState.draft,
            confirmed: null,
        });
    }

    const visibility = visibilityState.draft;
    const savedVisibility = visibilityState.confirmed ?? serverVisibility;

    function setVisibility(value: EventVisibility | null) {
        setVisibilityState((state) => ({ ...state, draft: value }));
    }

    const saveVisibility = useCallback(
        async (detailsSaved = false) => {
            if (!visibility || inFlight.current) return;
            inFlight.current = true;
            setSavingVisibility(true);
            const feedback = (message: string) =>
                toast.error(
                    detailsSaved ? "Se guardaron los datos del evento. " + message : message
                );
            try {
                const result = await setEventVisibility(eventId, visibility);
                if (result.error) {
                    feedback(result.error);
                    return;
                }
                // Keep the confirmed option selected until revalidation reaches this view.
                setVisibilityState((state) => ({
                    ...state,
                    draft: state.draft === visibility ? null : state.draft,
                    confirmed: state.server === visibility ? null : visibility,
                }));
                toast.success(
                    detailsSaved
                        ? "Se guardaron los datos y la visibilidad."
                        : "Visibilidad guardada."
                );
            } catch {
                feedback("No se pudo guardar la visibilidad. Vuelve a intentarlo.");
            } finally {
                inFlight.current = false;
                setSavingVisibility(false);
            }
        },
        [eventId, visibility]
    );

    return (
        <SaveContext.Provider
            value={{
                details,
                setDetails,
                visibility,
                savedVisibility,
                setVisibility,
                savingVisibility,
                saveVisibility,
            }}
        >
            {children}
        </SaveContext.Provider>
    );
}

export function useEventConfigurationSave() {
    return useContext(SaveContext);
}

export function EventSaveNotice() {
    const state = useEventConfigurationSave();
    const dirty = state?.details.dirty || state?.visibility;
    const pending = state?.details.pending || state?.savingVisibility;
    return (
        <p
            role="status"
            className="text-meevent-ink col-start-2 row-start-1 hidden min-h-4 items-center justify-end text-xs font-medium whitespace-nowrap sm:flex lg:col-start-3 lg:w-36"
        >
            {dirty && !pending && (
                <span className="inline-flex items-center gap-1.5">
                    <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" /> Cambios sin
                    guardar
                </span>
            )}
        </p>
    );
}

export function SaveEventDetails({ formId }: { formId?: string }) {
    const state = useEventConfigurationSave();
    const submitDetails = Boolean(formId && state?.details.dirty);
    const dirty = submitDetails || Boolean(state?.visibility);
    const pending = state?.details.pending || state?.savingVisibility;
    return (
        <Button
            type={submitDetails ? "submit" : "button"}
            form={formId}
            onClick={submitDetails ? undefined : () => void state?.saveVisibility()}
            variant="outline"
            aria-label={pending ? "Guardando cambios" : "Guardar cambios"}
            className={cn(
                "rounded-md px-2.5 max-sm:text-xs sm:px-4",
                dirty &&
                    "text-meevent-ink border-rose-300 bg-rose-50/60 ring-2 ring-rose-100 hover:bg-rose-50"
            )}
            disabled={!dirty || pending}
        >
            {pending && <Spinner aria-hidden="true" />}
            {pending ? (
                "Guardando…"
            ) : (
                <span>
                    Guardar<span className="max-sm:hidden"> cambios</span>
                </span>
            )}
        </Button>
    );
}
