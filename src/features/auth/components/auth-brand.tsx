import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";

export function AuthBrand({ width = 114 }: { width?: number }) {
    return (
        <span role="img" aria-label="Meevent" className="inline-flex" style={{ width }}>
            <span aria-hidden="true" className="flex w-full items-center gap-[6%] text-[#291820]">
                <MeeventMonogram className="h-auto w-1/4 shrink-0" />
                <MeeventLogo className="h-auto min-w-0 flex-1" showUnderline={false} />
            </span>
        </span>
    );
}
