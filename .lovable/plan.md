# SplitRight — Frontend-Only Build Plan

A bill-splitting app for friend groups, frontend only. Data lives in the browser (localStorage) — no accounts, no server, no database. Payer always owes ₹0 by construction.

## Visual direction

"Neo-utility focus v2" with editorial warmth: cream background (#FDFCFB), deep navy (#1A2B3C), orange accent (#FF6B35). Instrument Serif for headings, Inter for body. Soft rounded shapes, generous whitespace.

## Screens & flow

1. **Landing / Groups dashboard** (`/`) — list of your groups with member counts and pending balances; "+ New Group" button.
2. **New / Edit group** — name + list of member names (just text, no logins).
3. **Group detail** (`/groups/:groupId`) — past sessions list + "+ New Lunch" button.
4. **Bill editor** (`/sessions/:sessionId`) — the hero screen:
   - Header: venue name, date, group members shown as avatars, **Payer selector** (one tap)
   - Item list: each row = name, qty, unit price, chips of who consumed it
   - Add item: name, qty × price, then tag people
   - Split modes per item: **By item** (one person), **Shared** (split equally among tagged), **Equal** (everyone), **Custom** (manual ₹ per person)
   - Live per-person running totals at the bottom
5. **Settlement summary** (`/sessions/:sessionId/settle`) — "X owes Payer ₹Y" cards; Payer card shows ₹0 with badge; "Mark settled" toggle per person; "Copy summary" button (formatted text for WhatsApp).
6. **404** — keeps the existing themed not-found.

## Storage

Single `splitright` key in `localStorage` holding `{ groups, sessions, items, assignments, settlements }`. Wrapped in a `useStore` hook with typed selectors so we can swap to a backend later without refactoring screens.

## Split engine (pure TS)

`computeSettlement(session)` sums each member's share across `assignments`, skips the payer, returns `[{ debtor, amount }]`. UI imports this everywhere it shows balances — single source of truth. Payer's owed amount is hardcoded to 0 and never derived.

## Technical section

- TanStack Start file-routes under `src/routes/`
- shadcn/ui for inputs, dialogs, cards (already installed)
- Currency formatting: `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`
- Fonts loaded via `<link>` in `__root.tsx` head
- Tokens added to `src/styles.css` (`--background`, `--primary`, `--accent`, `--font-serif`, `--font-sans`)
- Mobile-first layout; works on the 458px viewport you're viewing in

## Out of scope

- Auth / accounts
- Backend / database / sync between devices
- Receipt OCR, payments, notifications

After you approve, I'll build the screens, tokens, and the split engine in one pass.
