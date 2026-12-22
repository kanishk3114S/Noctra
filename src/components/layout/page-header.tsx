type PageHeaderProps = {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
};

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <header className="mb-8 flex animate-rise flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div>
        <h1 className="type-title">{title}</h1>
        {description ? <div className="type-body mt-1 text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </header>
  );
}
