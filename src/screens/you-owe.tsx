import { Link } from "@tanstack/react-router";
import { useStore, computeSettlement } from "@/lib/store";
import { BottomNav } from "@/components/bottom-nav";
import { EmptyState, Avatar } from "@/components/app-shell";
import { formatINR } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "You owe — SplitRight" }] }),
  component: YouOwePage,
} as const;

type Row = {
  name: string;
  amount: number;
  count: number;
};

function YouOwePage() {
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);
  const groups = useStore((s) => s.groups);

  const byPayer = new Map<string, Row>();
  for (const s of sessions) {
    const g = groups.find((g) => g.id === s.groupId);
    if (!g) continue;
    const payer = g.members.find((m) => m.id === s.payerId);
    if (!payer) continue;
    const unsettled = computeSettlement(s, items).filter(
      (d) => !d.settled && d.amount > 0,
    );
    if (unsettled.length === 0) continue;
    const sum = unsettled.reduce((a, b) => a + b.amount, 0);
    const prev = byPayer.get(payer.id) ?? { name: payer.name, amount: 0, count: 0 };
    byPayer.set(payer.id, {
      name: payer.name,
      amount: prev.amount + sum,
      count: prev.count + 1,
    });
  }

  const rows = Array.from(byPayer.values()).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <Link to="/dashboard" className="text-xs text-muted-foreground font-semibold">
          ← Dashboard
        </Link>
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mt-3">
          What you owe
        </p>
        <h1 className="font-serif text-3xl">You owe</h1>
        <p className="font-serif text-2xl text-destructive mt-2">
          {formatINR(total)}
        </p>
      </header>

      <section className="max-w-3xl mx-auto px-5">
        {rows.length === 0 ? (
          <EmptyState
            title="Nothing pending"
            body="You're all settled up. Anyone you owe will appear here."
          />
        ) : (
          <ul className="space-y-2">
            {rows.map((r) => (
              <li
                key={r.name}
                className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3"
              >
                <Avatar name={r.name} size={40} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.count} unsettled session{r.count === 1 ? "" : "s"}
                  </p>
                </div>
                <p className="font-serif text-xl">{formatINR(r.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
