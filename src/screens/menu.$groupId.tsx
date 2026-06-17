import { notFound, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { useStore, actions } from "@/lib/store";
import { AppShell, EmptyState } from "@/components/app-shell";
import { formatINR } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Menu — SplitRight" }] }),
  component: MenuScreen,
  notFoundComponent: () => (
    <AppShell back={{ to: "/", label: "Groups" }}>
      <EmptyState title="Group not found" body="It may have been deleted." />
    </AppShell>
  ),
} as const;

function MenuScreen() {
  const { groupId } = useParams({ strict: false });
  const group = useStore((s) => s.groups.find((g) => g.id === groupId));
  const menu = useStore((s) =>
    s.menuItems.filter((m) => m.groupId === groupId),
  );

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const hydrated = useHydrated();
  if (!hydrated) return null;
  if (!group) throw notFound();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseFloat(price);
    if (!name.trim() || !Number.isFinite(p) || p < 0) return;
    if (editingId) {
      actions.updateMenuItem(editingId, { name, unitPrice: p });
    } else {
      actions.addMenuItem(group.id, name, p);
    }
    setName("");
    setPrice("");
    setEditingId(null);
  };

  return (
    <AppShell
      back={{
        to: "/groups/$groupId",
        params: { groupId: group.id },
        label: group.name,
      }}
    >
      <header className="mb-6">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-1">
          Menu
        </p>
        <h1 className="font-serif text-4xl leading-tight">{group.name}</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Save items and prices once. When you start a bill, tap to add them
          instantly — or type a new one any time.
        </p>
      </header>

      <form
        onSubmit={submit}
        className="bg-card border border-border rounded-2xl p-4 space-y-3 mb-6"
      >
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
          {editingId ? "Edit item" : "Add to menu"}
        </p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Margherita pizza"
          className="w-full px-3 py-2.5 rounded-xl bg-background border border-border outline-none focus:border-primary"
        />
        <div className="flex gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
              ₹
            </span>
            <input
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-background border border-border outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={!name.trim() || !price}
            className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-40"
          >
            {editingId ? "Save" : "Add"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName("");
                setPrice("");
              }}
              className="px-3 py-2.5 rounded-xl border border-border text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {menu.length === 0 ? (
        <EmptyState
          title="Empty menu"
          body="Add your usual orders so you don't retype them every lunch."
        />
      ) : (
        <ul className="space-y-2">
          {menu.map((m) => (
            <li
              key={m.id}
              className={`flex items-center gap-3 p-3 rounded-2xl border ${
                editingId === m.id
                  ? "bg-primary/5 border-primary/40"
                  : "bg-card border-border"
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{m.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatINR(m.unitPrice)} each
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingId(m.id);
                  setName(m.name);
                  setPrice(String(m.unitPrice));
                }}
                className="text-xs text-primary font-semibold"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  if (editingId === m.id) {
                    setEditingId(null);
                    setName("");
                    setPrice("");
                  }
                  actions.deleteMenuItem(m.id);
                }}
                className="text-xs text-muted-foreground hover:text-destructive"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
