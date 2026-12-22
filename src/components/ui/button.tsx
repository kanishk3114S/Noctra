import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "type-body inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-[background-color,border-color,color,translate] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
        secondary: "border border-secondary-border bg-secondary text-secondary-foreground hover:border-secondary-border-hover hover:bg-secondary-hover",
        ghost: "text-muted-foreground hover:bg-surface-raised hover:text-foreground",
        destructive: "bg-destructive-solid text-destructive-solid-foreground hover:bg-destructive-solid-hover",
        destructiveSubtle: "border border-destructive-subtle-border bg-destructive-subtle text-destructive-subtle-foreground hover:border-destructive hover:text-destructive",
      },
      size: {
        default: "h-10 px-4 pointer-coarse:h-11",
        lg: "h-12 px-6",
        icon: "size-10 pointer-coarse:size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type={type ?? "button"} className={classes} {...props} />;
}
