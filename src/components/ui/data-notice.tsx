import { cn } from "@/lib/cn";

export function DataNotice({ title, body, className, children }: { title: string; body?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center", className)}>
      <p className="display text-2xl text-fg">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{body}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
