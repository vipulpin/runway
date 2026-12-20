import { cn } from "@/lib/utils";

interface PageShellProps {
  title: string;
  lead?: string;
  children?: React.ReactNode;
  className?: string;
}

/** Standard page frame: exactly one h1 per page, a short lead line, then content. */
export function PageShell({ title, lead, children, className }: PageShellProps) {
  return (
    <div className={cn("mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14", className)}>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {lead ? <p className="mt-2 max-w-prose text-muted">{lead}</p> : null}
      <div className="mt-8">{children}</div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

/** Designed empty state, so no panel is ever blank (docs/04). */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section
      aria-labelledby="empty-state-title"
      className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8"
    >
      <h2 id="empty-state-title" className="text-xl font-semibold">
        {title}
      </h2>
      <p className="mt-1 max-w-prose text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}
