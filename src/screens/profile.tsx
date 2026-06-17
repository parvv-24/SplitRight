import { Link, useNavigate } from "@tanstack/react-router";
import { useExtras, extrasActions } from "@/lib/extras";
import { useStore, computeSettlement } from "@/lib/store";
import { BottomNav } from "@/components/bottom-nav";
import { Avatar } from "@/components/app-shell";
import { formatINR } from "@/lib/format";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Profile — SplitRight" }] }),
  component: ProfilePage,
} as const;function ProfilePage() {
  const profile = useExtras((s) => s.profile);
  const prefs = useExtras((s) => s.preferences);
  const sessions = useStore((s) => s.sessions);
  const items = useStore((s) => s.items);
  const navigate = useNavigate();

  const totalSessions = sessions.length;
  let totalSettled = 0;
  let payerCount = 0;
  let pending = 0;
  for (const s of sessions) {
    const debts = computeSettlement(s, items);
    totalSettled += debts.filter((d) => d.settled).reduce((a, b) => a + b.amount, 0);
    pending += debts.filter((d) => !d.settled).reduce((a, b) => a + b.amount, 0);
    if (s.payerId) payerCount++;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="max-w-3xl mx-auto px-5 pt-10 pb-6 text-center">
        <div className="mx-auto w-fit">
          <Avatar
            name={profile.name || "?"}
            size={84}
            colorClass="bg-primary text-primary-foreground"
          />
        </div>
        <h1 className="font-serif text-3xl mt-4">{profile.name || "Anonymous"}</h1>
        <p className="text-sm text-muted-foreground">
          {profile.phone ? `+91 ${profile.phone}` : "Not signed in"}
        </p>
        <Link
          to="/profile/setup"
          className="inline-block mt-3 text-sm text-primary font-semibold"
        >
          Edit profile
        </Link>
      </header>

      <section className="max-w-3xl mx-auto px-5 grid grid-cols-2 gap-2">
        <Stat label="Sessions" value={String(totalSessions)} />
        <Stat label="Times paid" value={String(payerCount)} />
        <Stat label="Settled" value={formatINR(totalSettled)} />
        <Stat label="Pending" value={formatINR(pending)} />
      </section>

      <section className="max-w-3xl mx-auto px-5 mt-8">
        <h2 className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
          Preferences
        </h2>
        <div className="rounded-2xl bg-card border border-border divide-y divide-border">
          <Row
            label="Currency"
            value={prefs.currency}
            onClick={() => {
              const next = prefs.currency === "INR" ? "USD" : "INR";
              extrasActions.setPreference("currency", next);
            }}
          />
          <Row
            label="Notifications"
            value={prefs.notify ? "On" : "Off"}
            onClick={() => extrasActions.setPreference("notify", !prefs.notify)}
          />
          <Row
            label="Theme"
            value={prefs.theme}
            onClick={() =>
              extrasActions.setPreference(
                "theme",
                prefs.theme === "light" ? "dark" : "light",
              )
            }
          />
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-5 mt-8 space-y-2">
        <Link
          to="/outstanding"
          className="block py-3 px-4 rounded-2xl bg-card border border-border font-medium"
        >
          Outstanding payments →
        </Link>
        <Link
          to="/friends"
          className="block py-3 px-4 rounded-2xl bg-card border border-border font-medium"
        >
          Friends & contacts →
        </Link>
        <button
          onClick={() => {
            extrasActions.signOut();
            navigate({ to: "/welcome" });
          }}
          className="w-full py-3 px-4 rounded-2xl border border-destructive/40 text-destructive font-medium"
        >
          Sign out
        </button>
      </section>

      <BottomNav />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
        {label}
      </p>
      <p className="font-serif text-2xl mt-1">{value}</p>
    </div>
  );
}

function Row({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center justify-between px-4 py-4 text-left"
    >
      <span className="font-medium">{label}</span>
      <span className="text-sm text-muted-foreground capitalize">{value}</span>
    </button>
  );
}
