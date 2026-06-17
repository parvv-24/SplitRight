import { Link, notFound, useNavigate, useParams } from "@tanstack/react-router";
import { useHydrated } from "@/lib/use-hydrated";
import { useState } from "react";
import {
  useStore,
  actions,
  computeSettlement,
  computeSessionTotals,
} from "@/lib/store";
import { formatINR, formatDate, avatarColor } from "@/lib/format";
import { AppShell, Avatar, EmptyState } from "@/components/app-shell";

export const routeOptions = {
  component: GroupDetail,
  notFoundComponent: () => (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <EmptyState title="Group not found" body="It may have been deleted." />
    </AppShell>
  ),
} as const;function GroupDetail() {
  const { groupId } = useParams({ strict: false });
  const group = useStore((s) => s.groups.find((g) => g.id === groupId));
  const sessions = useStore((s) =>
    s.sessions.filter((x) => x.groupId === groupId),
  );
  const items = useStore((s) => s.items);
  const [newOpen, setNewOpen] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [memberName, setMemberName] = useState("");

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!group) throw notFound();

  return (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <header className="mb-8">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
          Group
        </p>
        <h1 className="font-serif text-4xl leading-tight">{group.name}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {group.members.map((m) => (
            <span
              key={m.id}
              className={`flex items-center gap-2 pl-1 pr-3 py-1 rounded-full ${avatarColor(m.id)}`}
            >
              <Avatar name={m.name} size={22} colorClass="bg-white/60 text-foreground" />
              <span className="text-sm font-medium">{m.name}</span>
            </span>
          ))}
          {addingMember ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                actions.addMember(group.id, memberName);
                setMemberName("");
                setAddingMember(false);
              }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                onBlur={() => {
                  if (memberName.trim()) actions.addMember(group.id, memberName);
                  setMemberName("");
                  setAddingMember(false);
                }}
                placeholder="Name"
                className="bg-card border border-border rounded-full px-3 py-1 text-sm outline-none focus:border-primary w-28"
              />
            </form>
          ) : (
            <button
              onClick={() => setAddingMember(true)}
              className="px-3 py-1 rounded-full border border-dashed border-border text-sm text-muted-foreground hover:text-foreground hover:border-primary"
            >
              + Add
            </button>
          )}
        </div>
      </header>

      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="font-serif text-2xl">Lunches</h2>
        <div className="flex gap-2">
          <Link
            to="/menu/$groupId"
            params={{ groupId: group.id }}
            className="px-3 py-2 rounded-full border border-border text-sm font-medium hover:border-primary"
          >
            Menu
          </Link>
          <button
            onClick={() => setNewOpen(true)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-semibold"
          >
            + New lunch
          </button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          title="No lunches yet"
          body="Start a new bill — add the items, tag who ordered what, and SplitRight does the math."
        />
      ) : (
        <ul className="space-y-3">
          {sessions.map((s) => {
            const { total } = computeSessionTotals(s, items);
            const debts = computeSettlement(s, items);
            const pending = debts
              .filter((d) => !d.settled)
              .reduce((a, b) => a + b.amount, 0);
            const payer = group.members.find((m) => m.id === s.payerId);
            return (
              <li key={s.id}>
                <Link
                  to="/sessions/$sessionId"
                  params={{ sessionId: s.id }}
                  className="block bg-card p-5 rounded-2xl border border-border hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold flex items-center gap-2">
                        {formatDate(s.date)}
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] tracking-wider ${
                            s.kind === "one-time"
                              ? "bg-secondary/40 text-secondary-foreground"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          {s.kind === "one-time" ? "ONE-TIME" : "REGULAR"}
                        </span>
                      </p>
                      <h3 className="font-serif text-xl mt-0.5">
                        {s.venue || s.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        Paid by {payer?.name ?? "—"} ·{" "}
                        {formatINR(total)} total ·{" "}
                        {s.memberIds.length}/{group.members.length} present
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                        {pending > 0 ? "Pending" : "Settled"}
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

      {newOpen && (
        <NewSessionModal
          group={group}
          onClose={() => setNewOpen(false)}
        />
      )}
    </AppShell>
  );
}

function NewSessionModal({
  group,
  onClose,
}: {
  group: { id: string; members: { id: string; name: string }[] };
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [memberIds, setMemberIds] = useState(group.members.map((m) => m.id));
  const [payerId, setPayerId] = useState(group.members[0]?.id ?? "");
  const [kind, setKind] = useState<"regular" | "one-time">("regular");

  const toggle = (id: string) =>
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerId || memberIds.length < 2 || !memberIds.includes(payerId)) return;
    const s = actions.createSession({
      groupId: group.id,
      title: kind === "one-time" ? "One-time" : "Lunch",
      venue,
      date: new Date(date).toISOString(),
      payerId,
      memberIds,
      kind,
    });
    onClose();
    navigate({ to: "/sessions/$sessionId", params: { sessionId: s.id } });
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
        <h2 className="font-serif text-2xl">New lunch</h2>

        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Where
          </span>
          <input
            autoFocus
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="The Burger Joint"
            className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            When
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <div>
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Type
          </span>
          <div className="mt-1.5 flex gap-2">
            {(["regular", "one-time"] as const).map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => setKind(k)}
                className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  kind === k
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border"
                }`}
              >
                {k === "regular" ? "Regular" : "One-time"}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5">
            {kind === "regular"
              ? "Recurring meal with this group — settles into running balances."
              : "Ad-hoc bill — won't roll into long-term balances."}
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              Who came
            </span>
            <span className="text-[11px] text-muted-foreground">
              Untick anyone absent
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {group.members.map((m) => {
              const on = memberIds.includes(m.id);
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => toggle(m.id)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    on
                      ? "bg-secondary text-secondary-foreground border-secondary"
                      : "bg-card text-muted-foreground border-border line-through opacity-60"
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5">
            Only ticked members are billed. Anyone who didn't order can also be
            excluded from individual items later.
          </p>
        </div>

        <div>
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Who paid
          </span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {group.members
              .filter((m) => memberIds.includes(m.id))
              .map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setPayerId(m.id)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                    payerId === m.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border"
                  }`}
                >
                  {m.name}
                </button>
              ))}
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
            disabled={!payerId || memberIds.length < 2}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50"
          >
            Start bill
          </button>
        </div>
      </form>
    </div>
  );
}
