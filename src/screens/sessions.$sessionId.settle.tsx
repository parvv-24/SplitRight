import { notFound, useParams } from "@tanstack/react-router";
import { useHydrated } from "@/lib/use-hydrated";
import { useState } from "react";
import {
  useStore,
  actions,
  computeSettlement,
  computeSessionTotals,
  type Session,
  type Group,
  type Item,
} from "@/lib/store";
import { formatINR, formatDate, avatarColor } from "@/lib/format";
import { AppShell, Avatar, EmptyState } from "@/components/app-shell";

export const routeOptions = {
  component: Settle,
  notFoundComponent: () => (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <EmptyState title="Session not found" body="It may have been deleted." />
    </AppShell>
  ),
} as const;function Settle() {
  const { sessionId } = useParams({ strict: false });
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId));
  const group = useStore((s) =>
    session ? s.groups.find((g) => g.id === session.groupId) : undefined,
  );
  const items = useStore((s) =>
    s.items.filter((i) => i.sessionId === sessionId),
  );
  const [copied, setCopied] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!session || !group) throw notFound();

  const memberById = Object.fromEntries(group.members.map((m) => [m.id, m]));
  const payer = memberById[session.payerId];
  const { total } = computeSessionTotals(session, items);
  const debts = computeSettlement(session, items);
  const pending = debts.filter((d) => !d.settled).reduce((a, b) => a + b.amount, 0);

  const copy = async () => {
    const lines = [
      `${session.venue || "Lunch"} · ${formatDate(session.date)}`,
      `Total ${formatINR(total)} · Paid by ${payer?.name ?? "—"}`,
      "",
      ...debts.map(
        (d) =>
          `${memberById[d.memberId]?.name ?? "?"} owes ${payer?.name ?? "?"} ${formatINR(d.amount)}${d.settled ? " ✅" : ""}`,
      ),
      "",
      "— via SplitRight",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <AppShell
      back={{
        to: "/sessions/$sessionId",
        params: { sessionId: session.id },
        label: "Bill",
      }}
    >
      <header className="mb-6">
        <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
          Settlement · {formatDate(session.date)}
        </p>
        <h1 className="font-serif text-4xl leading-tight">
          {session.venue || "Lunch"}
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Total {formatINR(total)} · {formatINR(pending)} pending
        </p>
      </header>

      <ul className="space-y-2 mb-6">
        {debts.map((d) => {
          const m = memberById[d.memberId];
          return (
            <li
              key={d.memberId}
              className={`flex items-center gap-3 p-4 rounded-2xl border ${
                d.settled
                  ? "bg-muted border-border opacity-60"
                  : "bg-card border-border"
              }`}
            >
              <Avatar
                name={m?.name ?? "?"}
                size={40}
                colorClass={avatarColor(d.memberId)}
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">
                  {m?.name}{" "}
                  <span className="text-muted-foreground font-normal">owes</span>{" "}
                  {payer?.name}
                </p>
                <button
                  onClick={() => actions.toggleSettled(session.id, d.memberId)}
                  className="text-xs text-primary font-semibold mt-0.5"
                >
                  {d.settled ? "Mark unpaid" : "Mark settled"}
                </button>
              </div>
              <p className="font-serif text-xl">{formatINR(d.amount)}</p>
            </li>
          );
        })}
        <li className="flex items-center gap-3 p-4 rounded-2xl bg-primary/5 border border-primary/30">
          <Avatar
            name={payer?.name ?? "?"}
            size={40}
            colorClass="bg-primary text-primary-foreground"
          />
          <div className="flex-1">
            <p className="font-semibold">
              {payer?.name}{" "}
              <span className="text-muted-foreground font-normal">
                (Payer · always ₹0)
              </span>
            </p>
            <p className="text-[10px] text-primary uppercase font-bold tracking-widest mt-0.5">
              Owes nothing — by design
            </p>
          </div>
          <p className="font-serif text-xl text-primary">{formatINR(0)}</p>
        </li>
      </ul>

      <div className="space-y-2">
        <button
          onClick={() => setPreviewing(true)}
          disabled={debts.every((d) => d.settled)}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold disabled:opacity-40"
        >
          Preview &amp; confirm settlement
        </button>
        <button
          onClick={copy}
          className="w-full py-4 rounded-2xl bg-secondary text-secondary-foreground font-semibold"
        >
          {copied ? "Copied!" : "Copy summary for WhatsApp"}
        </button>
        <button
          onClick={() => {
            if (confirm("Delete this lunch and all its items?")) {
              actions.deleteSession(session.id);
              window.history.back();
            }
          }}
          className="w-full py-3 text-sm text-muted-foreground"
        >
          Delete this lunch
        </button>
      </div>

      {previewing && (
        <SettlementPreview
          session={session}
          group={group}
          items={items}
          onClose={() => setPreviewing(false)}
        />
      )}
    </AppShell>
  );
}

function SettlementPreview({
  session,
  group,
  items,
  onClose,
}: {
  session: Session;
  group: Group;
  items: Item[];
  onClose: () => void;
}) {
  const memberById = Object.fromEntries(group.members.map((m) => [m.id, m]));
  const payer = memberById[session.payerId];
  const { total, perMember } = computeSessionTotals(session, items);
  const debts = computeSettlement(session, items);
  const pendingTotal = debts
    .filter((d) => !d.settled)
    .reduce((a, b) => a + b.amount, 0);

  const confirmAll = () => {
    for (const d of debts) {
      if (!d.settled) actions.toggleSettled(session.id, d.memberId);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-end sm:place-items-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 border border-border max-h-[90vh] overflow-y-auto"
      >
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
          Settlement preview
        </p>
        <h2 className="font-serif text-2xl mt-1">
          {session.venue || session.title}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Total {formatINR(total)} · Paid by {payer?.name ?? "—"} ·{" "}
          {formatINR(pendingTotal)} pending
        </p>

        <ul className="mt-5 space-y-2">
          {session.memberIds.map((id) => {
            const m = memberById[id];
            const isPayer = id === session.payerId;
            const owed = isPayer ? 0 : perMember[id] ?? 0;
            const settled = !!session.settled[id];
            return (
              <li
                key={id}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${
                  isPayer
                    ? "bg-primary/5 border-primary/30"
                    : settled
                    ? "bg-muted border-border opacity-60"
                    : "bg-card border-border"
                }`}
              >
                <Avatar
                  name={m?.name ?? "?"}
                  size={36}
                  colorClass={
                    isPayer
                      ? "bg-primary text-primary-foreground"
                      : avatarColor(id)
                  }
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{m?.name}</p>
                  <p className="text-[10px] uppercase tracking-widest font-bold mt-0.5 text-muted-foreground">
                    {isPayer
                      ? "Payer · always ₹0"
                      : settled
                      ? "Already settled"
                      : `Owes ${payer?.name ?? "payer"}`}
                  </p>
                </div>
                <p
                  className={`font-serif text-lg tabular-nums ${
                    isPayer ? "text-primary" : ""
                  }`}
                >
                  {formatINR(owed)}
                </p>
              </li>
            );
          })}
        </ul>

        <p className="text-[11px] text-muted-foreground mt-4 leading-relaxed">
          Confirming marks every pending member as settled. The payer is
          excluded by design and always shows ₹0.
        </p>

        <div className="flex gap-2 mt-5">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl border border-border font-medium"
          >
            Cancel
          </button>
          <button
            onClick={confirmAll}
            disabled={pendingTotal === 0}
            className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold disabled:opacity-40"
          >
            Confirm settlement
          </button>
        </div>
      </div>
    </div>
  );
}
