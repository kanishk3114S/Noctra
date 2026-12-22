import { cn } from "@/lib/utils";

const CORNERS = [
  "-top-1.5 -left-1.5 border-t border-l group-hover/panel:-translate-0.5",
  "-top-1.5 -right-1.5 border-t border-r group-hover/panel:translate-x-0.5 group-hover/panel:-translate-y-0.5",
  "-bottom-1.5 -left-1.5 border-b border-l group-hover/panel:-translate-x-0.5 group-hover/panel:translate-y-0.5",
  "-right-1.5 -bottom-1.5 border-r border-b group-hover/panel:translate-0.5",
];

/** The one card surface in the app, held by four corner brackets. Do not nest panels. */
export function Panel({ className, children, ...props }: React.ComponentProps<"section">) {
  return (
    <section className={cn("group/panel relative border bg-surface p-4 sm:p-6", className)} {...props}>
      {CORNERS.map((corner) => (
        <span
          key={corner}
          aria-hidden
          className={cn("pointer-events-none absolute size-3 border-input transition-[translate,border-color] duration-200 ease-out group-hover/panel:border-foreground", corner)}
        />
      ))}
      {children}
    </section>
  );
}

export function PanelHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1", className)} {...props} />;
}

export function PanelTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return <h2 className={cn("type-heading", className)} {...props} />;
}
