import { Link, notFound, useParams } from "@tanstack/react-router";
import { useHydrated } from "@/lib/use-hydrated";
import { useMemo, useState } from "react";
import {
  useStore,
  actions,
  computeSessionTotals,
  computeItemShares,
  itemTotal,
  type Item,
  type SplitMode,
} from "@/lib/store";
import { formatINR, formatDate, avatarColor } from "@/lib/format";
import { AppShell, Avatar, EmptyState } from "@/components/app-shell";

export const routeOptions = {
  component: BillEditor,
  notFoundComponent: () => (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <EmptyState title="Session not found" body="It may have been deleted." />
    </AppShell>
  ),
} as const;function BillEditor() {
  const { sessionId } = useParams({ strict: false });
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId));
  const group = useStore((s) =>
    session ? s.groups.find((g) => g.id === session.groupId) : undefined,
  );
  const items = useStore((s) =>
    s.items.filter((i) => i.sessionId === sessionId),
  );
  const [editing, setEditing] = useState<Item | "new" | null>(null);

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!session || !group) throw notFound();

  const memberById = useMemo(
    () => Object.fromEntries(group.members.map((m) => [m.id, m])),
    [group],
  );
  const sessionMembers = session.memberIds
    .map((id) => memberById[id])
    .filter(Boolean);

  const { total, perMember } = computeSessionTotals(session, items);
  const payer = memberById[session.payerId];

  return (
    <AppShell
      back={{ to: "/groups/$groupId", params: { groupId: group.id }, label: group.name }}
    >
      {/* Hero */}
      <section className="bg-secondary text-secondary-foreground rounded-3xl p-6 mb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/50 font-bold">
              {formatDate(session.date)} · Active bill
            </p>
            <h1 className="font-serif text-3xl mt-1 leading-tight">
              {session.venue || "Lunch"}
            </h1>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/50 font-bold">
              Total
            </p>
            <p className="font-serif text-3xl text-primary">{formatINR(total)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="bg-primary text-primary-foreground px-2.5 py-1 rounded-full font-semibold">
            {payer?.name ?? "—"} paid
          </span>
          <span className="text-secondary-foreground/60">
            · {sessionMembers.length} eating
          </span>
        </div>
      </section>

      {/* Items */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="font-serif text-xl">
            Items <span className="text-muted-foreground">({items.length})</span>
          </h2>
          <div className="flex items-center gap-3">
            <Link
              to="/sessions/$sessionId/editor"
              params={{ sessionId: session.id }}
              className="text-primary text-sm font-semibold"
            >
              Live editor →
            </Link>
            <button
              onClick={() => setEditing("new")}
              className="text-primary text-sm font-semibold"
            >
              + Add item
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <button
            onClick={() => setEditing("new")}
            className="w-full py-8 border-2 border-dashed border-border rounded-2xl text-muted-foreground hover:text-foreground hover:border-primary transition-colors"
          >
            + Add the first item
          </button>
        ) : (
          <ul className="divide-y divide-border bg-card rounded-2xl border border-border overflow-hidden">
            {items.map((it) => {
              const tagged =
                it.mode === "equal"
                  ? sessionMembers
                  : it.participantIds
                      .map((id) => memberById[id])
                      .filter(Boolean);
              return (
                <li key={it.id}>
                  <button
                    onClick={() => setEditing(it)}
                    className="w-full text-left p-4 hover:bg-accent/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {it.name}
                          {it.quantity > 1 && (
                            <span className="text-muted-foreground font-normal text-sm ml-1.5">
                              ×{it.quantity}
                            </span>
                          )}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {tagged.map((m) => (
                            <span
                              key={m!.id}
                              className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${avatarColor(m!.id)}`}
                            >
                              {m!.name}
                            </span>
                          ))}
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground px-1.5 py-0.5">
                            · {modeLabel(it.mode)}
                          </span>
                        </div>
                      </div>
                      <p className="font-serif text-lg shrink-0">
                        {formatINR(itemTotal(it))}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Running totals */}
      <section className="mb-6">
        <h2 className="font-serif text-xl mb-3">Running totals</h2>
        <div className="grid grid-cols-2 gap-2">
          {sessionMembers.map((m) => {
            const isPayer = m!.id === session.payerId;
            return (
              <div
                key={m!.id}
                className={`p-4 rounded-2xl border ${
                  isPayer
                    ? "bg-primary/5 border-primary/30"
                    : "bg-card border-border"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Avatar name={m!.name} size={20} colorClass={avatarColor(m!.id)} />
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground truncate">
                    {m!.name}
                  </p>
                </div>
                <p className="font-serif text-xl">
                  {isPayer ? formatINR(0) : formatINR(perMember[m!.id] ?? 0)}
                </p>
                {isPayer && (
                  <p className="text-[10px] mt-1 text-primary uppercase font-bold tracking-widest">
                    Payer · owes nothing
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {items.length > 0 && (
        <Link
          to="/sessions/$sessionId/settle"
          params={{ sessionId: session.id }}
          className="block text-center bg-primary text-primary-foreground py-4 rounded-2xl font-semibold shadow-lg shadow-primary/20 active:scale-[0.98] transition-transform"
        >
          See who owes what →
        </Link>
      )}

      {editing && (
        <ItemModal
          key={editing === "new" ? "new" : editing.id}
          sessionId={session.id}
          sessionMembers={sessionMembers as { id: string; name: string }[]}
          payerId={session.payerId}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </AppShell>
  );
}

const modeLabel = (m: SplitMode) =>
  m === "equal"
    ? "Everyone"
    : m === "shared"
      ? "Shared"
      : m === "single"
        ? "Just them"
        : "Custom";

function ItemModal({
  sessionId,
  sessionMembers,
  payerId,
  item,
  onClose,
}: {
  sessionId: string;
  sessionMembers: { id: string; name: string }[];
  payerId: string;
  item: Item | null;
  onClose: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [quantity, setQuantity] = useState(item?.quantity ?? 1);
  const [unitPrice, setUnitPrice] = useState<number | "">(
    item?.unitPrice ?? "",
  );
  const [mode, setMode] = useState<SplitMode>(item?.mode ?? "shared");
  const [participantIds, setParticipantIds] = useState<string[]>(
    item?.participantIds ?? sessionMembers.map((m) => m.id),
  );
  const [customShares, setCustomShares] = useState<Record<string, number>>(
    item?.customShares ?? {},
  );

  const total = (Number(quantity) || 0) * (Number(unitPrice) || 0);
  const activeMembers = mode === "equal" ? sessionMembers.map((m) => m.id) : participantIds;
  const customSum = activeMembers.reduce(
    (a, id) => a + (customShares[id] ?? 0),
    0,
  );

  const toggle = (id: string) =>
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || total <= 0) return;
    const pids =
      mode === "equal" ? sessionMembers.map((m) => m.id) : participantIds;
    if (pids.length === 0) return;
    const payload = {
      sessionId,
      name: name.trim(),
      quantity: Number(quantity) || 1,
      unitPrice: Number(unitPrice) || 0,
      participantIds: mode === "single" ? pids.slice(0, 1) : pids,
      mode,
      customShares: mode === "custom" ? customShares : undefined,
    };
    if (item) actions.updateItem(item.id, payload);
    else actions.addItem(payload);
    onClose();
  };

  const remove = () => {
    if (item) actions.deleteItem(item.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-end sm:place-items-center p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full sm:max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 space-y-4 border border-border max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">{item ? "Edit item" : "Add item"}</h2>
          {item && (
            <button
              type="button"
              onClick={remove}
              className="text-sm text-destructive"
            >
              Delete
            </button>
          )}
        </div>

        <label className="block">
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Name
          </span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Butter chicken"
            className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              Qty
            </span>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              Unit price (₹)
            </span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={unitPrice}
              onChange={(e) =>
                setUnitPrice(e.target.value === "" ? "" : Number(e.target.value))
              }
              placeholder="0"
              className="mt-1.5 w-full bg-card border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
            />
          </label>
        </div>

        <div className="text-sm text-muted-foreground">
          Item total: <span className="text-foreground font-semibold">{formatINR(total)}</span>
        </div>

        <div>
          <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
            Split mode
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(
              [
                ["shared", "Shared", "Split equally among tagged"],
                ["single", "Just one", "One person ate it"],
                ["equal", "Everyone", "Split equally among all"],
                ["custom", "Custom", "Manual ₹ per person"],
              ] as [SplitMode, string, string][]
            ).map(([m, label, hint]) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  mode === m
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card"
                }`}
              >
                <p className="font-semibold text-sm">{label}</p>
                <p className="text-[11px] text-muted-foreground">{hint}</p>
              </button>
            ))}
          </div>
        </div>

        {mode !== "equal" && (
          <div>
            <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              {mode === "single" ? "Who ate it" : "Tagged"}
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {sessionMembers.map((m) => {
                const on =
                  mode === "single"
                    ? participantIds[0] === m.id
                    : participantIds.includes(m.id);
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() =>
                      mode === "single"
                        ? setParticipantIds([m.id])
                        : toggle(m.id)
                    }
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border ${
                      on
                        ? "bg-secondary text-secondary-foreground border-secondary"
                        : "bg-card text-muted-foreground border-border"
                    }`}
                  >
                    {m.name}
                    {m.id === payerId && (
                      <span className="ml-1 text-[10px] opacity-70">payer</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === "custom" && (
          <div className="space-y-2">
            {activeMembers.map((id) => {
              const m = sessionMembers.find((x) => x.id === id);
              if (!m) return null;
              return (
                <div key={id} className="flex items-center gap-3">
                  <span className="flex-1 text-sm">{m.name}</span>
                  <span className="text-muted-foreground text-sm">₹</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={customShares[id] ?? ""}
                    onChange={(e) =>
                      setCustomShares({
                        ...customShares,
                        [id]: Number(e.target.value) || 0,
                      })
                    }
                    placeholder="0"
                    className="w-24 bg-card border border-border rounded-lg px-2.5 py-1.5 text-right outline-none focus:border-primary"
                  />
                </div>
              );
            })}
            <p
              className={`text-xs ${Math.abs(customSum - total) < 0.01 ? "text-muted-foreground" : "text-destructive"}`}
            >
              Custom total {formatINR(customSum)} of {formatINR(total)}
            </p>
          </div>
        )}

        <div className="flex gap-2 pt-2 sticky bottom-0 bg-background">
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
            {item ? "Save" : "Add item"}
          </button>
        </div>
      </form>
    </div>
  );
}
