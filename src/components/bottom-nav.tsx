import { Link, useRouterState } from "@tanstack/react-router";

const tabs = [
  { to: "/dashboard", label: "Home", icon: "⌂" },
  { to: "/search", label: "Search", icon: "⌕" },
  { to: "/friends", label: "Friends", icon: "☻" },
  { to: "/notifications", label: "Alerts", icon: "◔" },
  { to: "/profile", label: "Profile", icon: "☺" },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur-md">
      <ul className="max-w-3xl mx-auto grid grid-cols-5">
        {tabs.map((t) => {
          const active = pathname === t.to;
          return (
            <li key={t.to}>
              <Link
                to={t.to}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] uppercase tracking-widest font-semibold ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span className="text-lg leading-none" aria-hidden>
                  {t.icon}
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
