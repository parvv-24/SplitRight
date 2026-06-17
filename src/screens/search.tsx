import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { useExtras } from "@/lib/extras";
import { BottomNav } from "@/components/bottom-nav";
import { formatDate } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Search — SplitRight" }] }),
  component: SearchPage,
} as const;function SearchPage() {
  const [q, setQ] = useState("");
  const groups = useStore((s) => s.groups);
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);
  const friends = useExtras((s) => s.friends);

  const norm = q.trim().toLowerCase();

  const gMatches = norm
    ? groups.filter((g) => g.name.toLowerCase().includes(norm))
    : [];
  const sMatches = norm
    ? sessions.filter(
        (s) =>
          s.venue.toLowerCase().includes(norm) ||
          s.title.toLowerCase().includes(norm),
      )
    : [];
  const iMatches = norm
    ? items.filter((i) => i.name.toLowerCase().includes(norm))
    : [];
  const fMatches = norm
    ? friends.filter(
        (f) =>
          f.name.toLowerCase().includes(norm) ||
          f.phone.includes(norm),
      )
    : [];

  const empty =
    norm &&
    gMatches.length + sMatches.length + iMatches.length + fMatches.length === 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
          Find anything
        </p>
        <h1 className="font-serif text-3xl mb-4">Search</h1>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Sessions, friends, items…"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
      </header>

      <section className="max-w-3xl mx-auto px-5 space-y-6">
        {!norm && (
          <p className="text-sm text-muted-foreground text-center py-12">
            Start typing to search across your groups, sessions, items and friends.
          </p>
        )}
        {empty && (
          <p className="text-sm text-muted-foreground text-center py-12">
            No matches for "{q}".
          </p>
        )}

        {gMatches.length > 0 && (
          <Group title="Groups">
            {gMatches.map((g) => (
              <Link
                key={g.id}
                to="/groups/$groupId"
                params={{ groupId: g.id }}
                className="block p-3 rounded-xl bg-card border border-border"
              >
                <p className="font-semibold">{g.name}</p>
                <p className="text-xs text-muted-foreground">
                  {g.members.length} members
                </p>
              </Link>
            ))}
          </Group>
        )}

        {sMatches.length > 0 && (
          <Group title="Sessions">
            {sMatches.map((s) => (
              <Link
                key={s.id}
                to="/sessions/$sessionId"
                params={{ sessionId: s.id }}
                className="block p-3 rounded-xl bg-card border border-border"
              >
                <p className="font-semibold">{s.venue || s.title}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(s.date)}
                </p>
              </Link>
            ))}
          </Group>
        )}

        {iMatches.length > 0 && (
          <Group title="Items">
            {iMatches.map((i) => (
              <Link
                key={i.id}
                to="/sessions/$sessionId"
                params={{ sessionId: i.sessionId }}
                className="block p-3 rounded-xl bg-card border border-border"
              >
                <p className="font-semibold">{i.name}</p>
                <p className="text-xs text-muted-foreground">
                  {i.quantity} × ₹{i.unitPrice}
                </p>
              </Link>
            ))}
          </Group>
        )}

        {fMatches.length > 0 && (
          <Group title="Friends">
            {fMatches.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-card border border-border"
              >
                <p className="font-semibold">{f.name}</p>
                <p className="text-xs text-muted-foreground">{f.phone}</p>
              </div>
            ))}
          </Group>
        )}
      </section>

      <BottomNav />
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
        {title}
      </h2>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
