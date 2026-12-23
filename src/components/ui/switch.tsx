import { cn } from "@/lib/utils";

/** A checkbox drawn as a switch. Give it a label. */
export function Switch({ className, ...props }: Omit<React.ComponentProps<"input">, "type" | "role">) {
  return (
    <span className={cn("relative inline-flex h-6 w-11 shrink-0", className)}>
      <input
        type="checkbox"
        role="switch"
        className="peer size-full cursor-pointer appearance-none rounded-md border border-input bg-background-secondary transition-colors checked:border-primary checked:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-1 left-1 size-4 rounded-sm bg-muted-foreground transition-transform duration-150 ease-out peer-checked:translate-x-5 peer-checked:bg-primary-foreground peer-disabled:opacity-50"
      />
    </span>
  );
}
