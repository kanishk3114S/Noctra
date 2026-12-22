type EmptyStateProps = {
  title: string;
  description: string;
  headingLevel?: "h1" | "h2" | "h3";
  /** The action that fills the space, when there is one that works. */
  children?: React.ReactNode;
};

export function EmptyState({ title, description, headingLevel: Heading = "h2", children }: EmptyStateProps) {
  return (
    <div className="max-w-md">
      <Heading className="type-heading">{title}</Heading>
      <p className="type-body mt-1 text-pretty text-muted-foreground">{description}</p>
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
