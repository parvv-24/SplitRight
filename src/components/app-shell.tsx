import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function AppShell({
  children,
  back,
}: {
  children: ReactNode;
  back?: { to: string; params?: Record<string, string>; label?: string };
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-background/80 border-b border-border">
        <div className="max-w-3xl mx-auto px-5 h-14 flex items-center justify-between">
          {back ? (
            <Link
              to={back.to as never}
              params={back.params as never}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
            >
              <span aria-hidden>←</span> {back.label ?? "Back"}
            </Link>
          ) : (
            <Link to="/" className="flex items-baseline gap-1.5">
              <span className="font-serif text-xl leading-none">SplitRight</span>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                lunch
              </span>
            </Link>
          )}
          {back && (
            <Link to="/" className="font-serif text-base">
              SplitRight
            </Link>
          )}
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-5 py-6 pb-24">{children}</main>
    </div>
  );
}

export function Avatar({
  name,
  className = "",
  size = 32,
  colorClass,
}: {
  name: string;
  size?: number;
  className?: string;
  colorClass?: string;
}) {
  const init = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={`inline-grid place-items-center rounded-full font-semibold ${
        colorClass ?? "bg-secondary text-secondary-foreground"
      } ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {init || "?"}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-6 border border-dashed border-border rounded-3xl bg-card/50">
      <h3 className="font-serif text-2xl mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-[36ch] mx-auto mb-6">
        {body}
      </p>
      {action}
    </div>
  );
}
