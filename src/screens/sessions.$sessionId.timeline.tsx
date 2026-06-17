import { notFound, useParams } from "@tanstack/react-router";
import { useHydrated } from "@/lib/use-hydrated";
import { useStore } from "@/lib/store";
import { useExtras } from "@/lib/extras";
import { AppShell, EmptyState } from "@/components/app-shell";
import { formatDate } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Timeline — SplitRight" }] }),
  component: Timeline,
} as const;function Timeline() {
  const { sessionId } = useParams({ strict: false });
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId));
  const items = useStore((s) => s.items.filter((i) => i.sessionId === sessionId));
  const events = useExtras((s) =>
    s.timeline.filter((e) => e.sessionId === sessionId),
  );

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!session) throw notFound();

  // Derive synthetic events from items + session metadata
  const synthetic = [
    {
      id: "created",
      kind: "session",
      text: `Session created at ${session.venue || session.title}`,
      createdAt: session.createdAt,
    },
    ...items.map((it) => ({
      id: `item-${it.id}`,
      kind: "expense",
      text: `Added "${it.name}" · ${it.quantity}× ₹${it.unitPrice} · split ${it.mode}`,
      createdAt: session.createdAt,
    })),
    ...events,
  ].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  return (
    <AppShell
      back={{
        to: "/sessions/$sessionId",
        params: { sessionId: session.id },
        label: "Bill",
      }}
    >
      <header className="mb-6">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-1">
          Audit trail · {formatDate(session.date)}
        </p>
        <h1 className="font-serif text-4xl">Timeline</h1>
      </header>

      {synthetic.length === 0 ? (
        <EmptyState title="No activity yet" body="Edits and payments will appear here." />
      ) : (
        <ol className="relative border-l-2 border-border ml-3 space-y-5 pl-6">
          {synthetic.map((e) => (
            <li key={e.id} className="relative">
              <span className="absolute -left-[33px] top-1.5 size-3 rounded-full bg-primary border-2 border-background" />
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                {e.kind} ·{" "}
                {new Date(e.createdAt).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              <p className="text-sm mt-0.5">{e.text}</p>
            </li>
          ))}
        </ol>
      )}
    </AppShell>
  );
}
