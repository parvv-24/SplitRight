import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { extrasActions } from "@/lib/extras";

export const routeOptions = {
  head: () => ({
    meta: [{ title: "Welcome — SplitRight" }],
  }),
  component: Welcome,
} as const;const slides = [
  {
    eyebrow: "Step 01",
    title: "Split lunches without the math",
    body: "Tag who ate what. SplitRight does the arithmetic so nobody pays extra.",
  },
  {
    eyebrow: "Step 02",
    title: "The payer never owes a rupee",
    body: "The person who paid the bill is always settled — by design, at every layer.",
  },
  {
    eyebrow: "Step 03",
    title: "One tap to settle",
    body: "Pay back over UPI, card or cash. Track who still owes what at a glance.",
  },
];

function Welcome() {
  const [i, setI] = useState(0);
  const navigate = useNavigate();
  const last = i === slides.length - 1;
  const s = slides[i];

  const finish = () => {
    extrasActions.completeOnboarding();
    navigate({ to: "/auth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col px-6 py-8">
      <div className="flex items-center justify-between">
        <span className="font-serif text-xl">SplitRight</span>
        <button onClick={finish} className="text-sm text-muted-foreground">
          Skip
        </button>
      </div>

      <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full">
        <p className="text-xs uppercase tracking-widest text-primary font-bold mb-3">
          {s.eyebrow}
        </p>
        <h1 className="font-serif text-5xl leading-[1.05] mb-5">
          {s.title.split(" ").slice(0, -2).join(" ")}{" "}
          <em className="text-primary">
            {s.title.split(" ").slice(-2).join(" ")}
          </em>
        </h1>
        <p className="text-base text-muted-foreground">{s.body}</p>
      </div>

      <div className="max-w-md mx-auto w-full space-y-5">
        <div className="flex gap-2 justify-center">
          {slides.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === i ? "w-8 bg-primary" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
        <button
          onClick={() => (last ? finish() : setI(i + 1))}
          className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-semibold"
        >
          {last ? "Get started" : "Next"}
        </button>
      </div>
    </div>
  );
}
