import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { extrasActions, useExtras } from "@/lib/extras";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Your profile — SplitRight" }] }),
  component: ProfileSetup,
} as const;function ProfileSetup() {
  const profile = useExtras((s) => s.profile);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [upi, setUpi] = useState(profile.upi);
  const navigate = useNavigate();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    extrasActions.setProfile({ name, email, upi });
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background px-6 py-10">
      <form onSubmit={submit} className="max-w-md mx-auto space-y-5">
        <header>
          <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
            One last thing
          </p>
          <h1 className="font-serif text-4xl leading-tight">
            Tell us about <em className="text-primary">you</em>
          </h1>
        </header>

        <Field label="Your name">
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Singh"
            className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
          />
        </Field>
        <Field label="Email (optional)">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
          />
        </Field>
        <Field label="UPI ID (for settlements)">
          <input
            value={upi}
            onChange={(e) => setUpi(e.target.value)}
            placeholder="aarav@upi"
            className="w-full px-4 py-3 rounded-2xl bg-card border border-border outline-none focus:border-primary"
          />
        </Field>

        <button
          type="submit"
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold"
        >
          Continue
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
        {label}
      </span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
