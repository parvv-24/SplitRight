import { Link } from "@tanstack/react-router";
import { useStore, computeSettlement, computeSessionTotals } from "@/lib/store";
import { useExtras } from "@/lib/extras";
import { formatINR, formatDate, avatarColor } from "@/lib/format";
import { BottomNav } from "@/components/bottom-nav";
import { Avatar } from "@/components/app-shell";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Dashboard — SplitRight" }] }),
  component: Dashboard,
} as const;function Dashboard() {
  const profile = useExtras((s) => s.profile);
  const notifications = useExtras((s) => s.notifications);
  const groups = useStore((s) => s.groups);
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);

  let owedToYou = 0;
  let youOwe = 0;
  for (const s of sessions) {
    const debts = computeSettlement(s, items).filter((d) => !d.settled);
    if (s.payerId && profile.name && s.payerId === "you-payer") {
      owedToYou += debts.reduce((a, b) => a + b.amount, 0);
    } else {
      youOwe += debts.reduce((a, b) => a + b.amount, 0) / Math.max(1, s.memberIds.length);
    }
  }
  const net = owedToYou - youOwe;

  const recentSessions = sessions.slice(0, 3);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="px-5 pt-8 pb-4 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              {greeting()}
            </p>
            <h1 className="font-serif text-3xl">
              {profile.name || "Friend"}
            </h1>
          </div>
          <Link
            to="/notifications"
            className="relative size-11 rounded-full bg-card border border-border grid place-items-center"
          >
            <span aria-hidden>◔</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 size-5 rounded-full bg-primary text-primary-foreground text-[10px] grid place-items-center font-bold">
                {unreadCount}
              </span>
            )}
          </Link>
        </div>

        <section className="rounded-3xl bg-gradient-to-br from-primary/10 via-card to-card border border-border p-6">
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-1">
            Net balance
          </p>
          <p
            className={`font-serif text-4xl ${net >= 0 ? "text-primary" : "text-destructive"}`}
          >
            {formatINR(Math.abs(net))}
            <span className="text-base text-muted-foreground ml-2 italic">
              {net >= 0 ? "in your favour" : "you owe"}
            </span>
          </p>
          <div className="grid grid-cols-2 gap-3 mt-5">
            <Stat to="/owed-to-you" label="Owed to you" value={formatINR(owedToYou)} tone="up" />
            <Stat to="/you-owe" label="You owe" value={formatINR(youOwe)} tone="down" />
          </div>
        </section>
      </header>

      <section className="px-5 max-w-3xl mx-auto mt-6">
        <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-3">
          Quick actions
        </h2>
        <div className="grid grid-cols-4 gap-2">
          <QuickAction to="/" label="New session" icon="＋" />
          <QuickAction to="/search" label="Scan receipt" icon="◳" />
          <QuickAction to="/friends" label="Friends" icon="☻" />
          <QuickAction to="/outstanding" label="Settle" icon="₹" />
        </div>
      </section>

      <section className="px-5 max-w-3xl mx-auto mt-8">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-serif text-xl">Active sessions</h2>
          <Link to="/" className="text-xs text-primary font-semibold">
            See all →
          </Link>
        </div>
        {recentSessions.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center border border-dashed border-border rounded-2xl">
            No sessions yet. Create a group from Home.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentSessions.map((s) => {
              const g = groups.find((g) => g.id === s.groupId);
              const { total } = computeSessionTotals(s, items);
              return (
                <li key={s.id}>
                  <Link
                    to="/sessions/$sessionId"
                    params={{ sessionId: s.id }}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-card border border-border"
                  >
                    <span
                      className={`size-11 rounded-xl grid place-items-center font-serif text-xl italic ${avatarColor(s.id)}`}
                    >
                      {(s.venue || "L")[0]?.toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">
                        {s.venue || s.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {g?.name} · {formatDate(s.date)}
                      </p>
                    </div>
                    <p className="font-serif text-lg">{formatINR(total)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="px-5 max-w-3xl mx-auto mt-8">
        <h2 className="font-serif text-xl mb-3">Recent activity</h2>
        {notifications.slice(0, 4).length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center border border-dashed border-border rounded-2xl">
            Nothing yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {notifications.slice(0, 4).map((n) => (
              <li
                key={n.id}
                className="flex items-start gap-3 p-3 rounded-2xl bg-card border border-border"
              >
                <Avatar name={n.title} size={32} />
                <div className="flex-1">
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.body}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomNav />
    </div>
  );
}

function Stat({ to, label, value, tone }: { to: string; label: string; value: string; tone: "up" | "down" }) {
  return (
    <Link
      to={to as never}
      className="block rounded-2xl bg-background/60 border border-border p-3 hover:border-primary/40 transition-colors"
    >
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
        {label}
      </p>
      <p className={`font-serif text-xl ${tone === "up" ? "text-primary" : "text-foreground"}`}>
        {value}
      </p>
    </Link>
  );
}

function QuickAction({ to, label, icon }: { to: string; label: string; icon: string }) {
  return (
    <Link
      to={to as never}
      className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-card border border-border text-center"
    >
      <span className="size-10 rounded-full bg-primary/10 text-primary grid place-items-center text-lg">
        {icon}
      </span>
      <span className="text-[11px] font-semibold leading-tight">{label}</span>
    </Link>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
