import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, actions, computeSettlement } from "@/lib/store";
import { formatINR, formatDate, avatarColor } from "@/lib/format";
import { AppShell, Avatar, EmptyState } from "@/components/app-shell";

export const routeOptions = {
  head: () => ({
    meta: [
      { title: "SplitRight — Your groups" },
      {
        name: "description",
        content:
          "Track lunch bills with friends. Split by what each person ordered. Payer always owes ₹0.",
      },
    ],
  }),
  component: GroupsDashboard,
} as const;function GroupsDashboard() {
  const groups = useStore((s) => s.groups);
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);
  const [open, setOpen] = useState(false);

  return (
    <AppShell>
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
            Your lunches
          </p>
          <h1 className="font-serif text-4xl leading-tight">
            Split it <em className="text-primary">right.</em>
          </h1>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link
            to="/dashboard"
            className="bg-card border border-border px-4 py-2 rounded-full text-sm font-medium"
          >
            Dashboard
          </Link>
          <button
            onClick={() => setOpen(true)}
            className="bg-secondary text-secondary-foreground px-4 py-2 rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
          >
            + New group
          </button>
        </div>
      </header>

      {groups.length === 0 ? (
        <EmptyState
          title="No groups yet"
          body="Create a group for the friends you eat lunch with. Add their names — no accounts needed."
          action={
            <button
              onClick={() => setOpen(true)}
              className="bg-primary text-primary-foreground px-5 py-2.5 rounded-full text-sm font-semibold"
            >
              Create your first group
            </button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => {
            const gSessions = sessions.filter((s) => s.groupId === g.id);
            const pending = gSessions.reduce((sum, s) => {
              const debts = computeSettlement(s, items);
              return (
                sum +
                debts
                  .filter((d) => !d.settled)
                  .reduce((a, b) => a + b.amount, 0)
              );
            }, 0);
            return (
              <li key={g.id}>
                <Link
                  to="/groups/$groupId"
                  params={{ groupId: g.id }}
                  className="block bg-card p-5 rounded-2xl border border-border hover:border-primary/30 transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`size-12 rounded-xl grid place-items-center font-serif text-2xl italic ${avatarColor(g.id)}`}
                    >
                      {g.name[0]?.toUpperCase() ?? "G"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
                        {g.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {g.members.length} member
                        {g.members.length === 1 ? "" : "s"} ·{" "}
                        {gSessions.length} lunch
                        {gSessions.length === 1 ? "" : "es"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                        Pending
                      </p>
                      <p
                        className={`font-serif text-lg ${pending > 0 ? "text-primary" : "text-muted-foreground"}`}
                      >
                        {formatINR(pending)}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <footer className="mt-12 text-center text-xs text-muted-foreground">
        Data lives in this browser. No accounts, no servers.
      </footer>

      {open && <NewGroupModal onClose={() => setOpen(false)} />}
    </AppShell>
  );
}

function NewGroupModal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [members, setMembers] = useState(["", "", ""]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = members.filter((m) => m.trim());
    if (!name.trim() || cleaned.length < 2) return;
    const g = actions.createGroup(name, cleaned);
    onClose();
    navigate({ to: "/groups/$groupId", params: { groupId: g.id } });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-end sm:place-items-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full sm:max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 space-y-5 border border-border"
      >
        <div>
          <h2 className="font-serif text-2xl">New group</h2>
          <p className="text-sm text-muted-foreground">
            Add at least 2 friends.
          </p>
        </div>
        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Group name
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Friday Lunch Crew"
            className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
          />
        </label>
        <div>
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Members
          </span>
          <div className="mt-1.5 space-y-2">
            {members.map((m, i) => (
              <input
                key={i}
                value={m}
                onChange={(e) => {
                  const next = [...members];
                  next[i] = e.target.value;
                  setMembers(next);
                }}
                placeholder={`Friend ${i + 1}`}
                className="w-full bg-card border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary"
              />
            ))}
            <button
              type="button"
              onClick={() => setMembers([...members, ""])}
              className="text-sm text-primary font-medium"
            >
              + Add another
            </button>
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-border font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  );
}
