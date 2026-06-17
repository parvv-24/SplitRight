import { Link, notFound, useParams } from "@tanstack/react-router";
import { useHydrated } from "@/lib/use-hydrated";
import { useMemo, useState } from "react";
import {
  useStore,
  actions,
  computeSessionTotals,
  computeItemShares,
  itemTotal,
  type SplitMode,
  type Item,
} from "@/lib/store";
import { AppShell, Avatar, EmptyState } from "@/components/app-shell";
import { formatINR, avatarColor } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Split editor — SplitRight" }] }),
  component: SplitEditor,
  notFoundComponent: () => (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <EmptyState title="Session not found" body="It may have been deleted." />
    </AppShell>
  ),
} as const;type Kind = "food" | "activity";

function SplitEditor() {
  const { sessionId } = useParams({ strict: false });
  const session = useStore((s) => s.sessions.find((x) => x.id === sessionId));
  const group = useStore((s) =>
    session ? s.groups.find((g) => g.id === session.groupId) : undefined,
  );
  const items = useStore((s) => s.items.filter((i) => i.sessionId === sessionId));
  const menu = useStore((s) =>
    session ? s.menuItems.filter((m) => m.groupId === session.groupId) : [],
  );

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!session || !group) throw notFound();

  const memberById = useMemo(
    () => Object.fromEntries(group.members.map((m) => [m.id, m])),
    [group],
  );
  const members = session.memberIds.map((id) => memberById[id]).filter(Boolean);

  // Draft state — live preview source
  const [kind, setKind] = useState<Kind>("food");
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [mode, setMode] = useState<SplitMode>("shared");
  const [participants, setParticipants] = useState<string[]>(session.memberIds);
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const draft: Item = {
    id: "draft",
    sessionId: session.id,
    name: name || (kind === "food" ? "New item" : "New activity"),
    quantity: Math.max(0, parseFloat(qty) || 0),
    unitPrice: Math.max(0, parseFloat(price) || 0),
    mode,
    participantIds:
      mode === "equal" ? session.memberIds : participants.length ? participants : [],
    customShares:
      mode === "custom"
        ? Object.fromEntries(
            participants.map((id) => [id, parseFloat(custom[id] ?? "") || 0]),
          )
        : undefined,
  };

  const draftTotal = itemTotal(draft);
  const draftShares = computeItemShares(draft, session.memberIds);
  const draftMap: Record<string, number> = {};
  draftShares.forEach((s) => (draftMap[s.memberId] = s.amount));

  const customSum = participants.reduce(
    (a, id) => a + (parseFloat(custom[id] ?? "") || 0),
    0,
  );
  const customValid = mode !== "custom" || Math.abs(customSum - draftTotal) < 0.01;

  const sessionTotals = computeSessionTotals(session, items);
  // Preview totals as if draft were added on top
  const previewPerMember: Record<string, number> = { ...sessionTotals.perMember };
  draftShares.forEach((s) => {
    previewPerMember[s.memberId] = (previewPerMember[s.memberId] ?? 0) + s.amount;
  });
  const previewTotal = sessionTotals.total + draftTotal;

  const toggleParticipant = (id: string) => {
    setParticipants((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : [...p, id],
    );
  };

  const reset = () => {
    setName("");
    setQty("1");
    setPrice("");
    setMode("shared");
    setParticipants(session.memberIds);
    setCustom({});
    setEditingId(null);
  };

  const loadItem = (it: Item) => {
    setEditingId(it.id);
    setName(it.name);
    setQty(String(it.quantity));
    setPrice(String(it.unitPrice));
    setMode(it.mode);
    setParticipants(
      it.mode === "equal" ? session.memberIds : it.participantIds,
    );
    setCustom(
      it.customShares
        ? Object.fromEntries(
            Object.entries(it.customShares).map(([k, v]) => [k, String(v)]),
          )
        : {},
    );
  };

  const save = () => {
    if (!draft.name.trim() || draftTotal <= 0) return;
    if (mode === "single" && participants.length !== 1) return;
    if (!customValid) return;

    const payload = {
      sessionId,
      name: draft.name,
      quantity: draft.quantity,
      unitPrice: draft.unitPrice,
      mode,
      participantIds: draft.participantIds,
      customShares: draft.customShares,
    };
    if (editingId) actions.updateItem(editingId, payload);
    else actions.addItem(payload);
    reset();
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
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-1">
          Live editor
        </p>
        <h1 className="font-serif text-4xl leading-tight">
          Split it as you <em className="text-primary">type</em>
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Add items or activities and watch each person's share update instantly.
        </p>
      </header>

      <div className="grid md:grid-cols-[1fr_320px] gap-6">
        {/* Editor panel */}
        <section className="space-y-5">
          {/* Kind switcher */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-card border border-border">
            {(["food", "activity"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`py-2.5 rounded-xl text-sm font-semibold capitalize transition ${
                  kind === k
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                }`}
              >
                {k === "food" ? "Food / item" : "Activity"}
              </button>
            ))}
          </div>

          {/* Menu picker */}
          {kind === "food" && menu.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
                From menu
              </p>
              <div className="flex flex-wrap gap-2">
                {menu.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setName(m.name);
                      setPrice(String(m.unitPrice));
                      if (!qty || qty === "0") setQty("1");
                    }}
                    className="px-3 py-1.5 rounded-full bg-card border border-border text-sm hover:border-primary"
                  >
                    <span className="font-medium">{m.name}</span>
                    <span className="ml-2 text-muted-foreground">
                      {formatINR(m.unitPrice)}
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Tap to autofill — or just type below for an off-menu item.
              </p>
            </div>
          )}

          {/* Name + qty + price */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={kind === "food" ? "Margherita pizza" : "Bowling lane"}
                className="flex-1 px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary text-lg"
              />
              {kind === "food" && name.trim() && price && (
                <button
                  type="button"
                  onClick={() => {
                    actions.addMenuItem(
                      group.id,
                      name,
                      parseFloat(price) || 0,
                    );
                  }}
                  className="px-3 py-3 rounded-2xl border border-dashed border-border text-xs text-muted-foreground hover:text-primary hover:border-primary whitespace-nowrap"
                  title="Save to menu"
                >
                  + menu
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <LabeledInput
                label={kind === "food" ? "Quantity" : "Units"}
                value={qty}
                onChange={setQty}
                inputMode="numeric"
              />
              <LabeledInput
                label={kind === "food" ? "Unit ₹" : "Total ₹"}
                value={price}
                onChange={setPrice}
                inputMode="decimal"
                placeholder="0.00"
              />
            </div>
            <p className="text-xs text-muted-foreground text-right">
              Line total{" "}
              <span className="font-serif text-base text-foreground">
                {formatINR(draftTotal)}
              </span>
            </p>
          </div>

          {/* Mode chips */}
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
              Split mode
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "shared", label: "Shared" },
                  { id: "single", label: "One person" },
                  { id: "equal", label: "Equal · all" },
                  { id: "custom", label: "Custom ₹" },
                ] as { id: SplitMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === "equal") setParticipants(session.memberIds);
                    if (m.id === "single" && participants.length !== 1) {
                      setParticipants(participants.slice(0, 1));
                    }
                  }}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
                    mode === m.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border text-foreground"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Participants */}
          {mode !== "equal" && (
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
                {mode === "single"
                  ? "Pick one person"
                  : mode === "custom"
                  ? "Tag people and set amounts"
                  : "Who shared this?"}
              </p>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const on = participants.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        if (mode === "single") setParticipants([m.id]);
                        else toggleParticipant(m.id);
                      }}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium transition ${
                        on
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-card border-border text-muted-foreground"
                      }`}
                    >
                      <Avatar
                        name={m.name}
                        size={22}
                        colorClass={avatarColor(m.id)}
                      />
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom amounts */}
          {mode === "custom" && participants.length > 0 && (
            <div className="space-y-2">
              {participants.map((id) => {
                const m = memberById[id];
                return (
                  <div key={id} className="flex items-center gap-3">
                    <Avatar
                      name={m?.name ?? "?"}
                      size={32}
                      colorClass={avatarColor(id)}
                    />
                    <span className="flex-1 text-sm font-medium truncate">
                      {m?.name}
                    </span>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                        ₹
                      </span>
                      <input
                        inputMode="decimal"
                        value={custom[id] ?? ""}
                        onChange={(e) =>
                          setCustom({ ...custom, [id]: e.target.value })
                        }
                        placeholder="0.00"
                        className="w-28 pl-7 pr-3 py-2 rounded-xl bg-card border border-border outline-none focus:border-primary text-right"
                      />
                    </div>
                  </div>
                );
              })}
              <p
                className={`text-xs text-right ${
                  customValid ? "text-muted-foreground" : "text-destructive"
                }`}
              >
                Allocated {formatINR(customSum)} of {formatINR(draftTotal)}
                {!customValid && " — must match line total"}
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            {editingId && (
              <button
                onClick={reset}
                className="flex-1 py-3 rounded-2xl border border-border font-medium"
              >
                Cancel edit
              </button>
            )}
            <button
              disabled={!name.trim() || draftTotal <= 0 || !customValid}
              onClick={save}
              className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold disabled:opacity-40"
            >
              {editingId ? "Update item" : "Add to bill"}
            </button>
          </div>

          {/* Existing items */}
          {items.length > 0 && (
            <div className="pt-4">
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
                On the bill ({items.length})
              </p>
              <ul className="space-y-2">
                {items.map((it) => (
                  <li
                    key={it.id}
                    className={`flex items-center gap-3 p-3 rounded-2xl border ${
                      editingId === it.id
                        ? "bg-primary/5 border-primary/40"
                        : "bg-card border-border"
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{it.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {it.quantity} × ₹{it.unitPrice} · {it.mode}
                      </p>
                    </div>
                    <p className="font-serif">{formatINR(itemTotal(it))}</p>
                    <button
                      onClick={() => loadItem(it)}
                      className="text-xs text-primary font-semibold"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => {
                        if (editingId === it.id) reset();
                        actions.deleteItem(it.id);
                      }}
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Live preview panel */}
        <aside className="md:sticky md:top-20 self-start">
          <div className="rounded-3xl bg-secondary text-secondary-foreground p-5">
            <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/60 font-bold">
              Live preview
            </p>
            <p className="font-serif text-3xl mt-1">{formatINR(previewTotal)}</p>
            <p className="text-xs text-secondary-foreground/70">
              after this {kind === "food" ? "item" : "activity"} ({formatINR(draftTotal)} new)
            </p>

            <ul className="mt-5 space-y-2.5">
              {members.map((m) => {
                const now = sessionTotals.perMember[m.id] ?? 0;
                const next = previewPerMember[m.id] ?? 0;
                const delta = draftMap[m.id] ?? 0;
                const isPayer = m.id === session.payerId;
                const max = Math.max(...members.map((mm) => previewPerMember[mm.id] ?? 0), 1);
                const widthPct = (next / max) * 100;
                return (
                  <li key={m.id}>
                    <div className="flex items-center gap-2 text-sm">
                      <Avatar
                        name={m.name}
                        size={24}
                        colorClass={avatarColor(m.id)}
                      />
                      <span className="flex-1 truncate font-medium">
                        {m.name}
                        {isPayer && (
                          <span className="ml-1.5 text-[9px] uppercase tracking-widest text-primary font-bold">
                            payer
                          </span>
                        )}
                      </span>
                      <span className="font-serif tabular-nums">
                        {formatINR(next)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-secondary-foreground/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    {delta > 0 && (
                      <p className="text-[10px] text-primary font-semibold mt-0.5">
                        + {formatINR(delta)} from this line
                      </p>
                    )}
                    {now > 0 && delta === 0 && !isPayer && (
                      <p className="text-[10px] text-secondary-foreground/50 mt-0.5">
                        unchanged
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <Link
            to="/sessions/$sessionId/settle"
            params={{ sessionId: session.id }}
            className="block text-center mt-3 py-3 rounded-2xl bg-card border border-border text-sm font-semibold"
          >
            Go to settlement →
          </Link>
        </aside>
      </div>
    </AppShell>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  inputMode,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  inputMode?: "numeric" | "decimal";
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
        {label}
      </span>
      <input
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
      />
    </label>
  );
}
