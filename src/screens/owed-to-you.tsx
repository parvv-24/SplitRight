import { Link } from "@tanstack/react-router";
import { useExtras } from "@/lib/extras";
import { BottomNav } from "@/components/bottom-nav";
import { EmptyState, Avatar } from "@/components/app-shell";
import { formatINR } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Owed to you — SplitRight" }] }),
  component: OwedToYouPage,
} as const;

type Row = { name: string; amount: number; count: number };

function OwedToYouPage() {
  const outstanding = useExtras((s) => s.outstanding);

  const map = new Map<string, Row>();
  for (const o of outstanding) {
    if (o.direction !== "owes_me" || o.status !== "pending") continue;
    const key = o.who.trim().toLowerCase();
    const prev = map.get(key) ?? { name: o.who, amount: 0, count: 0 };
    map.set(key, {
      name: o.who,
      amount: prev.amount + o.amount,
      count: prev.count + 1,
    });
  }

  const rows = Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <Link to="/dashboard" className="text-xs text-muted-foreground font-semibold">
          ← Dashboard
        </Link>
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mt-3">
          What people owe you
        </p>
        <h1 className="font-serif text-3xl">Owed to you</h1>
        <p className="font-serif text-2xl text-primary mt-2">{formatINR(total)}</p>
      </header>

      <section className="max-w-3xl mx-auto px-5">
        {rows.length === 0 ? (
          <EmptyState
            title="Nobody owes you"
            body="When you record a payment owed to you, it'll show up here."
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
                    {r.count} pending entr{r.count === 1 ? "y" : "ies"}
                  </p>
                </div>
                <p className="font-serif text-xl text-primary">
                  {formatINR(r.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
