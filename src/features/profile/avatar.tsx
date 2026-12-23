import Image from "next/image";

import { cn } from "@/lib/utils";

import { AVATAR_PIXELS } from "./about";

type AvatarProps = {
  /** Null shows the first letter of the name. */
  id: string | null;
  name: string;
  /** Sets the size, such as "size-10". */
  className?: string;
};

/** Always beside the name it belongs to, so it says nothing to screen readers. */
export function Avatar({ id, name, className }: AvatarProps) {
  const frame = cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border bg-surface-raised", className);
  if (id === null) {
    return (
      <span aria-hidden className={cn(frame, "font-display text-muted-foreground")}>
        {Array.from(name.trim()).at(0)?.toUpperCase()}
      </span>
    );
  }
  // Already small, and only for signed-in people, so the image optimizer has nothing to do.
  return <Image unoptimized loading="eager" src={`/api/avatars/${id}`} alt="" width={AVATAR_PIXELS} height={AVATAR_PIXELS} className={cn(frame, "object-cover")} />;
}
