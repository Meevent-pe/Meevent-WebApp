"use client";

import { publishEventAction } from "@/features/events/actions/event.actions";
import { MutationForm } from "@/features/events/components/workflow-controls";
import { useEventConfigurationSave } from "./event-configuration-save";

export function RequestEventPublication({ eventId, ready }: { eventId: number; ready: boolean }) {
    const state = useEventConfigurationSave();
    return (
        <MutationForm
            submit="Solicitar publicación"
            submitDisabled={
                !ready ||
                Boolean(
                    state?.details.dirty ||
                    state?.details.pending ||
                    state?.visibility ||
                    state?.savingVisibility
                )
            }
            submitClassName="rounded-md bg-meevent-ink px-2.5 hover:bg-meevent-ink/90 max-sm:text-xs sm:px-4"
            action={() => publishEventAction(eventId)}
        />
    );
}
