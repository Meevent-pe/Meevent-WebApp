import { JourneyNotice } from "@/shared/components/ui/journey-notice";

interface FormAlertProps {
    type: "error" | "success";
    message: string;
    traceId?: string;
}

export function FormAlert({ type, message, traceId }: FormAlertProps) {
    return (
        <JourneyNotice tone={type}>
            <p>{message}</p>
            {traceId && <p className="mt-1 text-xs">Código de seguimiento: {traceId}</p>}
        </JourneyNotice>
    );
}
