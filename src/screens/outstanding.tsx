
import { useState } from "react";
import { useExtras, extrasActions } from "@/lib/extras";
import { useStore, computeSettlement } from "@/lib/store";
import { BottomNav } from "@/components/bottom-nav";
import { EmptyState } from "@/components/app-shell";
import { formatINR, formatDate } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Outstanding — SplitRight" }] }),
  component: OutstandingPage,
} as const;function OutstandingPage() {
  const outstanding = useExtras((s) => s.outstanding);
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);
  const groups = useStore((s) => s.groups);
  const [tab, setTab] = useState<"i_owe" | "owes_me">("i_owe");
  const [recording, setRecording] = useState(false);

  // Derive simple "you owe" list from sessions: per session, sum of unpaid debts from non-payer members.
  const derived: {
    id: string;
    who: string;
    amount: number;
    when: string;
    where: string;
  }[] = [];
  for (const s of sessions) {
    const g = groups.find((g) => g.id === s.groupId);
    if (!g) continue;
    const memberById = Object.fromEntries(g.members.map((m) => [m.id, m]));
    const payer = memberById[s.payerId];
    for (const d of computeSettlement(s, items)) {
      if (d.settled || d.amount <= 0) continue;
      derived.push({
        id: `${s.id}-${d.memberId}`,
        who: payer?.name ?? "Payer",
        amount: d.amount,
        when: s.date,
        where: s.venue || s.title,
      });
    }
  }

  const list =
    tab === "i_owe"
      ? derived
      : outstanding.filter((o) => o.direction === "owes_me" && o.status === "pending");

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
          Money in motion
        </p>
        <h1 className="font-serif text-3xl">Outstanding</h1>

        <div className="mt-5 grid grid-cols-2 p-1 rounded-2xl bg-card border border-border">
          <button
            onClick={() => setTab("i_owe")}
            className={`py-2.5 rounded-xl text-sm font-semibold transition ${
              tab === "i_owe"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            You owe
          </button>
          <button
            onClick={() => setTab("owes_me")}
            className={`py-2.5 rounded-xl text-sm font-semibold transition ${
              tab === "owes_me"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            Owed to you
          </button>
        </div>
      </header>

      <section className="max-w-3xl mx-auto px-5">
        {list.length === 0 ? (
          <EmptyState
            title={tab === "i_owe" ? "Nothing pending" : "Nobody owes you"}
            body="Outstanding amounts will appear here as sessions are created and settled."
          />
        ) : tab === "i_owe" ? (
          <ul className="space-y-2">
            {derived.map((d) => (
              <li
                key={d.id}
                className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">
                    You owe <span className="text-primary">{d.who}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {d.where} · {formatDate(d.when)}
                  </p>
                </div>
                <p className="font-serif text-xl">{formatINR(d.amount)}</p>
              </li>
            ))}
            <li>
              <button
                onClick={() => setRecording(true)}
                className="w-full mt-4 py-3 rounded-2xl border border-dashed border-border text-sm font-medium"
              >
                + Record a manual payment
              </button>
            </li>
          </ul>
        ) : (
          <ul className="space-y-2">
            {outstanding
              .filter((o) => o.direction === "owes_me" && o.status === "pending")
              .map((o) => (
              <li
                key={o.id}
                className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{o.who}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.note || o.method.toUpperCase()}
                  </p>
                </div>
                <p className="font-serif text-xl text-primary">
                  {formatINR(o.amount)}
                </p>
                <button
                  onClick={() =>
                    extrasActions.updateOutstanding(o.id, { status: "settled" })
                  }
                  className="text-xs text-primary font-semibold"
                >
                  Settle
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recording && <RecordPaymentModal onClose={() => setRecording(false)} />}
      <BottomNav />
    </div>
  );
}

function RecordPaymentModal({ onClose }: { onClose: () => void }) {
  const [who, setWho] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"upi" | "card" | "cash">("upi");
  const [note, setNote] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseFloat(amount);
    if (!who.trim() || !(n > 0)) return;
    extrasActions.recordOutstanding({
      direction: "owes_me",
      who: who.trim(),
      amount: n,
      method,
      note: note.trim(),
    });
    extrasActions.notify({
      kind: "confirm",
      title: "Payment recorded",
      body: `${who} · ${method.toUpperCase()} · awaiting confirmation`,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-end sm:place-items-center"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full sm:max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 space-y-4 border border-border"
      >
        <h2 className="font-serif text-2xl">Record payment</h2>
        <input
          autoFocus
          required
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="From whom?"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
        <input
          required
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount in ₹"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
        <div className="grid grid-cols-3 gap-2">
          {(["upi", "card", "cash"] as const).map((m) => (
            <button
              type="button"
              key={m}
              onClick={() => setMethod(m)}
              className={`py-2.5 rounded-xl text-sm font-semibold border ${
                method === m
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border"
              }`}
            >
              {m.toUpperCase()}
            </button>
          ))}
        </div>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional)"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-2xl border border-border font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold"
          >
            Record
          </button>
        </div>
      </form>
    </div>
  );
}
