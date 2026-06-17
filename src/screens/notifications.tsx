
import { useExtras, extrasActions } from "@/lib/extras";
import { BottomNav } from "@/components/bottom-nav";
import { EmptyState } from "@/components/app-shell";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Notifications — SplitRight" }] }),
  component: NotificationsPage,
} as const;const ICONS: Record<string, string> = {
  reminder: "◔",
  receipt: "₹",
  confirm: "✓",
  expense: "+",
  member: "☻",
  status: "◉",
};

function NotificationsPage() {
  const notifications = useExtras((s) => s.notifications);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Alerts
          </p>
          <h1 className="font-serif text-3xl">Notifications</h1>
        </div>
        {unread > 0 && (
          <button
            onClick={() => extrasActions.markAllRead()}
            className="text-sm text-primary font-semibold"
          >
            Mark all read
          </button>
        )}
      </header>

      <section className="max-w-3xl mx-auto px-5">
        {notifications.length === 0 ? (
          <EmptyState
            title="All caught up"
            body="Payment reminders, receipts and member activity will appear here."
          />
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => (
              <li
                key={n.id}
                onClick={() => extrasActions.markRead(n.id)}
                className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer ${
                  n.read
                    ? "bg-card border-border opacity-60"
                    : "bg-card border-primary/30"
                }`}
              >
                <span className="size-9 rounded-full bg-primary/10 text-primary grid place-items-center text-lg shrink-0">
                  {ICONS[n.kind] ?? "•"}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
                    {new Date(n.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                {!n.read && <span className="size-2 rounded-full bg-primary mt-2" />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
