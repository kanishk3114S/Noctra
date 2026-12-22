import { cn } from "@/lib/utils";

export function Label({ className, ...props }: React.ComponentProps<"label">) {
  return <label className={cn("type-label mb-1.5 block font-semibold", className)} {...props} />;
}
