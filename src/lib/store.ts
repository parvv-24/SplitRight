import { useSyncExternalStoreWithSelector } from "use-sync-external-store/shim/with-selector";

const shallowEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null)
    return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
    return true;
  }
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  for (const k of ka)
    if (!Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
      return false;
  return true;
};

export type Member = { id: string; name: string };
export type Group = {
  id: string;
  name: string;
  members: Member[];
  createdAt: string;
};

export type SplitMode = "shared" | "single" | "equal" | "custom";

export type Item = {
  id: string;
  sessionId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  /** member ids who consumed this item (subset of session.memberIds) */
  participantIds: string[];
  mode: SplitMode;
  /** for "custom" mode: explicit per-member amount; sums to total */
  customShares?: Record<string, number>;
};

export type SessionKind = "regular" | "one-time";

export type Session = {
  id: string;
  groupId: string;
  title: string;
  venue: string;
  date: string; // ISO
  payerId: string;
  /** members participating in this session (absent members are simply not included) */
  memberIds: string[];
  /** settled per member */
  settled: Record<string, boolean>;
  /** regular = recurring meal with this group; one-time = ad-hoc */
  kind: SessionKind;
  createdAt: string;
};

export type MenuItem = {
  id: string;
  groupId: string;
  name: string;
  unitPrice: number;
};

export type State = {
  groups: Group[];
  sessions: Session[];
  items: Item[];
  menuItems: MenuItem[];
};

const KEY = "splitright:v1";

const empty: State = { groups: [], sessions: [], items: [], menuItems: [] };

const load = (): State => {
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      groups: parsed.groups ?? [],
      sessions: parsed.sessions ?? [],
      items: parsed.items ?? [],
      menuItems: parsed.menuItems ?? [],
    };
  } catch {
    return empty;
  }
};

let state: State = load();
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

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStoreWithSelector(
    subscribe,
    () => state,
    () => empty,
    selector,
    shallowEqual,
  );
}

export const getState = () => state;

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

/* ---------- mutations ---------- */

export const actions = {
  createGroup(name: string, memberNames: string[]): Group {
    const group: Group = {
      id: uid(),
      name: name.trim() || "Untitled group",
      members: memberNames
        .map((n) => n.trim())
        .filter(Boolean)
        .map((n) => ({ id: uid(), name: n })),
      createdAt: new Date().toISOString(),
    };
    state = { ...state, groups: [group, ...state.groups] };
    emit();
    return group;
  },
  updateGroup(id: string, patch: Partial<Pick<Group, "name" | "members">>) {
    state = {
      ...state,
      groups: state.groups.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    };
    emit();
  },
  deleteGroup(id: string) {
    const sessIds = state.sessions.filter((s) => s.groupId === id).map((s) => s.id);
    state = {
      groups: state.groups.filter((g) => g.id !== id),
      sessions: state.sessions.filter((s) => s.groupId !== id),
      items: state.items.filter((i) => !sessIds.includes(i.sessionId)),
      menuItems: state.menuItems.filter((m) => m.groupId !== id),
    };
    emit();
  },
  addMember(groupId: string, name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    state = {
      ...state,
      groups: state.groups.map((g) =>
        g.id === groupId
          ? { ...g, members: [...g.members, { id: uid(), name: trimmed }] }
          : g,
      ),
    };
    emit();
  },
  createSession(input: {
    groupId: string;
    title: string;
    venue: string;
    date: string;
    payerId: string;
    memberIds: string[];
    kind?: SessionKind;
  }): Session {
    const session: Session = {
      id: uid(),
      groupId: input.groupId,
      title: input.title.trim() || "Lunch",
      venue: input.venue.trim(),
      date: input.date,
      payerId: input.payerId,
      memberIds: input.memberIds,
      settled: {},
      kind: input.kind ?? "regular",
      createdAt: new Date().toISOString(),
    };
    state = { ...state, sessions: [session, ...state.sessions] };
    emit();
    return session;
  },
  updateSession(id: string, patch: Partial<Session>) {
    state = {
      ...state,
      sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    };
    emit();
  },
  deleteSession(id: string) {
    state = {
      ...state,
      sessions: state.sessions.filter((s) => s.id !== id),
      items: state.items.filter((i) => i.sessionId !== id),
    };
    emit();
  },
  toggleSettled(sessionId: string, memberId: string) {
    state = {
      ...state,
      sessions: state.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, settled: { ...s.settled, [memberId]: !s.settled[memberId] } }
          : s,
      ),
    };
    emit();
  },
  addItem(item: Omit<Item, "id">): Item {
    const it: Item = { ...item, id: uid() };
    state = { ...state, items: [...state.items, it] };
    emit();
    return it;
  },
  updateItem(id: string, patch: Partial<Item>) {
    state = {
      ...state,
      items: state.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    };
    emit();
  },
  deleteItem(id: string) {
    state = { ...state, items: state.items.filter((i) => i.id !== id) };
    emit();
  },
  addMenuItem(groupId: string, name: string, unitPrice: number): MenuItem | null {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const m: MenuItem = {
      id: uid(),
      groupId,
      name: trimmed,
      unitPrice: Math.max(0, unitPrice),
    };
    state = { ...state, menuItems: [m, ...state.menuItems] };
    emit();
    return m;
  },
  updateMenuItem(id: string, patch: Partial<Pick<MenuItem, "name" | "unitPrice">>) {
    state = {
      ...state,
      menuItems: state.menuItems.map((m) =>
        m.id === id
          ? {
              ...m,
              ...(patch.name !== undefined ? { name: patch.name.trim() || m.name } : {}),
              ...(patch.unitPrice !== undefined
                ? { unitPrice: Math.max(0, patch.unitPrice) }
                : {}),
            }
          : m,
      ),
    };
    emit();
  },
  deleteMenuItem(id: string) {
    state = { ...state, menuItems: state.menuItems.filter((m) => m.id !== id) };
    emit();
  },
};

/* ---------- split engine ----------
 * Source of truth for who owes the payer how much.
 * Payer Invariant: payer always owes 0; never appears as debtor.
 */

export type Share = { memberId: string; amount: number };

export const itemTotal = (i: Item) =>
  Math.max(0, i.quantity) * Math.max(0, i.unitPrice);

export function computeItemShares(item: Item, sessionMemberIds: string[]): Share[] {
  const total = itemTotal(item);
  const participants =
    item.mode === "equal"
      ? sessionMemberIds
      : item.participantIds.filter((id) => sessionMemberIds.includes(id));

  if (total === 0 || participants.length === 0) {
    return participants.map((id) => ({ memberId: id, amount: 0 }));
  }

  if (item.mode === "custom" && item.customShares) {
    return participants.map((id) => ({
      memberId: id,
      amount: Math.max(0, item.customShares?.[id] ?? 0),
    }));
  }

  if (item.mode === "single") {
    const only = participants[0];
    return [{ memberId: only, amount: total }];
  }

  // "shared" or "equal" -> equal split among participants
  const per = total / participants.length;
  return participants.map((id) => ({ memberId: id, amount: per }));
}

export function computeSessionTotals(session: Session, items: Item[]) {
  const perMember: Record<string, number> = {};
  session.memberIds.forEach((id) => (perMember[id] = 0));
  let total = 0;
  for (const it of items) {
    if (it.sessionId !== session.id) continue;
    total += itemTotal(it);
    for (const s of computeItemShares(it, session.memberIds)) {
      perMember[s.memberId] = (perMember[s.memberId] ?? 0) + s.amount;
    }
  }
  return { total, perMember };
}

export type Debt = { memberId: string; amount: number; settled: boolean };

/** Payer Invariant: payer is excluded from debts and always shown as ₹0. */
export function computeSettlement(session: Session, items: Item[]): Debt[] {
  const { perMember } = computeSessionTotals(session, items);
  return session.memberIds
    .filter((id) => id !== session.payerId)
    .map((id) => ({
      memberId: id,
      amount: perMember[id] ?? 0,
      settled: !!session.settled[id],
    }));
}
