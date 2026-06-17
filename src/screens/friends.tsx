
import { useState } from "react";
import { useExtras, extrasActions } from "@/lib/extras";
import { BottomNav } from "@/components/bottom-nav";
import { Avatar, EmptyState } from "@/components/app-shell";
import { avatarColor } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Friends — SplitRight" }] }),
  component: FriendsPage,
} as const;function FriendsPage() {
  const friends = useExtras((s) => s.friends);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = friends.filter(
    (f) =>
      f.name.toLowerCase().includes(query.toLowerCase()) ||
      f.phone.includes(query),
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-8 pb-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
              Your network
            </p>
            <h1 className="font-serif text-3xl">Friends</h1>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-semibold"
          >
            + Add
          </button>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or phone"
          className="mt-5 w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
      </header>

      <section className="max-w-3xl mx-auto px-5">
        {filtered.length === 0 ? (
          <EmptyState
            title="No friends yet"
            body="Add friends to invite them into lunch sessions and track balances."
            action={
              <button
                onClick={() => setOpen(true)}
                className="bg-primary text-primary-foreground px-5 py-2.5 rounded-full text-sm font-semibold"
              >
                Add a friend
              </button>
            }
          />
        ) : (
          <ul className="space-y-2">
            {filtered.map((f) => (
              <li
                key={f.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-card border border-border"
              >
                <Avatar name={f.name} size={40} colorClass={avatarColor(f.id)} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{f.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.phone || "No number"}
                  </p>
                </div>
                <button
                  onClick={() => extrasActions.removeFriend(f.id)}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open && <AddFriendModal onClose={() => setOpen(false)} />}
      <BottomNav />
    </div>
  );
}

function AddFriendModal({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    extrasActions.addFriend(name, phone);
    onClose();
  };

  const share = async () => {
    const link = `${window.location.origin}/welcome?invite=${encodeURIComponent(name || "friend")}`;
    try {
      await navigator.clipboard.writeText(link);
      alert("Invite link copied!");
    } catch {
      prompt("Copy this link:", link);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm grid place-items-end sm:place-items-center"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-background rounded-t-3xl sm:rounded-3xl p-6 space-y-4 border border-border"
      >
        <h2 className="font-serif text-2xl">Add a friend</h2>
        <input
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Friend's name"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          placeholder="Phone (optional)"
          inputMode="numeric"
          className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={share}
            className="flex-1 py-3 rounded-2xl border border-border font-medium"
          >
            Share invite link
          </button>
          <button
            type="submit"
            className="flex-1 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold"
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
}
