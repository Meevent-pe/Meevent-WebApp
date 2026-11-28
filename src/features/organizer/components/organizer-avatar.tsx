import { UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";
import { cn } from "@/shared/lib/utils";

export function OrganizerAvatar({
    name,
    logoUrl,
    className,
}: {
    name: string;
    logoUrl: string | null;
    className?: string;
}) {
    const image = trustedCloudinaryImage(logoUrl);
    const initials = name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("");

    return (
        <Avatar
            aria-hidden="true"
            className={cn("border border-rose-200 hover:translate-y-0 hover:scale-100", className)}
        >
            {image && <AvatarImage src={image} alt="" className="object-cover" />}
            <AvatarFallback className="text-meevent-ink bg-rose-50 text-sm [font-size:inherit] font-semibold">
                {initials.toLocaleUpperCase("es-PE") || <UserRound className="size-4" />}
            </AvatarFallback>
        </Avatar>
    );
}
