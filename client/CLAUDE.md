# Client (React) Standards

Applies to everything under `client/`.

## Folder structure

Group by type first, then by feature (`landing`, `chat`, `admin`):

```
src/
├── pages/<feature>/        Route-level components, one per URL (ChatPage, TicketsPage…)
├── components/<feature>/   Components used by those pages (ChatWindow, AdminLayout, StatusBadge…)
├── store/                  Zustand stores, one per feature (chatStore, adminStore)
├── api/                    Typed API clients + the shared `request` helper (http.ts)
└── utils/                  Plain helper functions, no JSX (format.ts)
```

- A page file ends in `Page` and is only rendered by a route in `App.tsx`.
- Layouts (e.g. `AdminLayout`) are components, so they live in `components/<feature>/`.
- A component used by more than one feature goes in `components/shared/`.
- No feature folders at the root of `src/` (no `src/admin/`).

## Components

- Functional components only. No class components.
- Declare components as arrow functions assigned to a `const`:

```tsx
type MessageInputProps = { placeholder?: string };

export const MessageInput = ({ placeholder = "Type…" }: MessageInputProps) => {
  return <input placeholder={placeholder} />;
};
```

- Named exports only. No `export default`.
- Arrow functions for every function in `client/`, not only components: helpers, API calls, store actions. No `function` declarations.
- One component per file. The file is named after the component (`MessageInput.tsx`).
- Type props with a `type` named `<Component>Props`, declared above the component in the same file.
