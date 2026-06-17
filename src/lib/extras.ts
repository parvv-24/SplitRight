import { useSyncExternalStore } from "react";

export type Profile = {
  name: string;
  phone: string;
  email: string;
  upi: string;
  avatarColor?: string;
  onboarded: boolean;
  authed: boolean;
};

export type Friend = {
  id: string;
  name: string;
  phone: string;
  addedAt: string;
};

export type Notification = {
  id: string;
  kind: "reminder" | "receipt" | "confirm" | "expense" | "member" | "status";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export type TimelineEvent = {
  id: string;
  sessionId: string;
  kind: string;
  text: string;
  createdAt: string;
};

export type Outstanding = {
  id: string;
  direction: "owes_me" | "i_owe";
  who: string;
  amount: number;
  note: string;
  method: "upi" | "card" | "cash";
  status: "pending" | "settled" | "disputed";
  createdAt: string;
};

export type Extras = {
  profile: Profile;
  friends: Friend[];
  notifications: Notification[];
  timeline: TimelineEvent[];
  outstanding: Outstanding[];
  preferences: { currency: string; theme: "light" | "dark"; notify: boolean };
};

const KEY = "splitright:extras:v1";

const empty: Extras = {
  profile: { name: "", phone: "", email: "", upi: "", onboarded: false, authed: false },
  friends: [],
  notifications: [],
  timeline: [],
  outstanding: [],
  preferences: { currency: "INR", theme: "light", notify: true },
};

const load = (): Extras => {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
};

let state: Extras = load();
const listeners = new Set<() => void>();
const emit = () => {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  }
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useExtras<T>(selector: (s: Extras) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(empty),
  );
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const extrasActions = {
  setProfile(patch: Partial<Profile>) {
    state = { ...state, profile: { ...state.profile, ...patch } };
    emit();
  },
  completeOnboarding() {
    state = { ...state, profile: { ...state.profile, onboarded: true } };
    emit();
  },
  signIn(phone: string) {
    state = { ...state, profile: { ...state.profile, phone, authed: true } };
    emit();
  },
  signOut() {
    state = { ...state, profile: { ...state.profile, authed: false } };
    emit();
  },
  addFriend(name: string, phone: string) {
    if (!name.trim()) return;
    state = {
      ...state,
      friends: [
        { id: uid(), name: name.trim(), phone: phone.trim(), addedAt: new Date().toISOString() },
        ...state.friends,
      ],
    };
    emit();
  },
  removeFriend(id: string) {
    state = { ...state, friends: state.friends.filter((f) => f.id !== id) };
    emit();
  },
  notify(n: Omit<Notification, "id" | "createdAt" | "read">) {
    state = {
      ...state,
      notifications: [
        { ...n, id: uid(), createdAt: new Date().toISOString(), read: false },
        ...state.notifications,
      ],
    };
    emit();
  },
  markRead(id: string) {
    state = {
      ...state,
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n,
      ),
    };
    emit();
  },
  markAllRead() {
    state = {
      ...state,
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    };
    emit();
  },
  logEvent(sessionId: string, kind: string, text: string) {
    state = {
      ...state,
      timeline: [
        { id: uid(), sessionId, kind, text, createdAt: new Date().toISOString() },
        ...state.timeline,
      ],
    };
    emit();
  },
  recordOutstanding(o: Omit<Outstanding, "id" | "createdAt" | "status">) {
    state = {
      ...state,
      outstanding: [
        { ...o, id: uid(), createdAt: new Date().toISOString(), status: "pending" },
        ...state.outstanding,
      ],
    };
    emit();
  },
  updateOutstanding(id: string, patch: Partial<Outstanding>) {
    state = {
      ...state,
      outstanding: state.outstanding.map((o) =>
        o.id === id ? { ...o, ...patch } : o,
      ),
    };
    emit();
  },
  setPreference<K extends keyof Extras["preferences"]>(
    key: K,
    val: Extras["preferences"][K],
  ) {
    state = { ...state, preferences: { ...state.preferences, [key]: val } };
    emit();
  },
};

/** Seed some helpful demo notifications on first run if empty. */
export function seedDemoNotifications() {
  if (state.notifications.length > 0) return;
  extrasActions.notify({
    kind: "reminder",
    title: "Welcome to SplitRight",
    body: "Create your first lunch session to get started.",
  });
}
