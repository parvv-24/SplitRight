import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { extrasActions, useExtras } from "@/lib/extras";

export const routeOptions = {
  head: () => ({ meta: [{ title: "Sign in — SplitRight" }] }),
  component: Auth,
} as const;function Auth() {
  const [phone, setPhone] = useState("");
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [err, setErr] = useState("");
  const profile = useExtras((s) => s.profile);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendOtp = () => {
    if (!/^\d{10}$/.test(phone)) {
      setErr("Enter a valid 10-digit number");
      return;
    }
    setErr("");
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setSent(code);
    setStage("otp");
    setResendIn(30);
  };

  const verify = () => {
    if (otp !== sent) {
      setErr("Incorrect code. Try again.");
      return;
    }
    extrasActions.signIn(phone);
    if (!profile.name) navigate({ to: "/profile/setup" });
    else navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col px-6 py-10">
      <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
        <p className="text-xs uppercase tracking-widest text-muted-foreground font-bold mb-2">
          {stage === "phone" ? "Sign in" : "Verify"}
        </p>
        <h1 className="font-serif text-4xl leading-tight mb-2">
          {stage === "phone" ? (
            <>
              What's your <em className="text-primary">number?</em>
            </>
          ) : (
            <>
              Check your <em className="text-primary">messages</em>
            </>
          )}
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          {stage === "phone"
            ? "We'll text you a one-time code. No password needed."
            : `Code sent to +91 ${phone}. (Demo OTP: ${sent})`}
        </p>

        {stage === "phone" ? (
          <div className="space-y-4">
            <div className="flex gap-2">
              <span className="px-4 py-4 rounded-2xl bg-card border border-border font-medium">
                +91
              </span>
              <input
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="98765 43210"
                className="flex-1 px-4 py-4 rounded-2xl bg-card border border-border outline-none focus:border-primary text-lg"
              />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <button
              onClick={sendOtp}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold"
            >
              Send code
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <input
              inputMode="numeric"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="w-full text-center tracking-[1em] px-4 py-5 rounded-2xl bg-card border border-border outline-none focus:border-primary text-3xl font-serif"
            />
            {err && <p className="text-sm text-destructive">{err}</p>}
            <button
              onClick={verify}
              className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold"
            >
              Verify & continue
            </button>
            <button
              disabled={resendIn > 0}
              onClick={sendOtp}
              className="w-full py-2 text-sm text-muted-foreground disabled:opacity-50"
            >
              {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
            </button>
            <button
              onClick={() => {
                setStage("phone");
                setOtp("");
                setErr("");
              }}
              className="w-full py-2 text-sm text-primary"
            >
              ← Change number
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
