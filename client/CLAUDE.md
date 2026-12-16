# Client (React) Standards

Applies to everything under `client/`.

## Folder structure

Group by type first, then by feature (`landing`, `chat`, `admin`):

```
src/
├── pages/<feature>/        Route-level components, one per URL (LandingPage, ChatPage, TicketsPage…)
├── components/<feature>/   Components used by those pages (ChatWidget, AdminLayout, StatusBadge…)
├── icons/                  Hand-drawn SVG icon components, for any feature (TicketIcon). Product images are files in `public/images/products/`
├── store/                  Zustand stores, one per feature (chatStore, adminStore, authStore)
├── api/                    Typed API clients + the shared `request` helper (http.ts)
├── utils/                  Plain helper functions, no JSX (format.ts)
└── test/                   Test setup and helpers, imported only by tests (setup.ts, deferred.ts)
```

- A page file ends in `Page` and is only rendered by a route in `App.tsx`.
- Layouts (e.g. `AdminLayout`) are components, so they live in `components/<feature>/`.
- A component used by more than one feature goes in `components/shared/`.
- No feature folders at the root of `src/` (no `src/admin/`). `icons/` is a type folder, like `utils/`.
- The chat is one feature in two places: `ChatWindow` fills its container, and `ChatPage` (`/chat`) or `ChatWidget` (the floating bubble on `/`) sets its size.

## Styling

- Every enabled `<button>` gets the pointer cursor from a base rule in `src/index.css` (Tailwind v4 removed it). Don't add `cursor-pointer` per button.
- Layers on the storefront: sticky header `z-40`, chat widget and bubble `z-50`, mobile menu and its backdrop `z-[60]`. Something that must cover the bubble needs `z-[60]` or more.
- Every animation gets a `motion-reduce:` variant that turns it off, for users who ask their OS for less motion (see `MobileMenu`).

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

## Tests

- Vitest + React Testing Library in jsdom, configured in the `test` block of `vite.config.ts`. Run `npm test` (once) or `npm run test:watch`.
- A test sits next to the file it tests: `chatStore.test.ts`, `MessageInput.test.tsx`. The same rules apply as in the app code: arrow functions, named imports.
- Find elements the way a user does: `getByRole`, `getByLabelText`, `getByText`. Not CSS classes or test ids. A test that can't find a control by its label has found an accessibility bug (the login dialog's Password label was one).
- Use `@testing-library/user-event` for clicks and typing: it fires the full chain of events a real browser does. Use `fireEvent` only where user-event can't help: with fake timers (`ChatWidget.test.tsx`) and for events it can't produce, such as Enter during IME composition (`MessageInput.test.tsx`).
- Mock the `api/` modules with `vi.mock`, never the network. Only `http.test.ts` stubs `fetch`.
- Reset every store in `beforeEach` with `useXStore.setState(useXStore.getInitialState(), true)`, and use `vi.resetAllMocks()`, not `clearAllMocks()`: clearing keeps queued `mockResolvedValueOnce` answers, which then leak into the next test.
- `src/test/setup.ts` stubs `scrollIntoView` (jsdom has no layout), and after each test unmounts what was rendered and clears `localStorage`. jsdom also has no `matchMedia`: a test that needs it stubs it with `vi.stubGlobal`.
- To check state while a request is still running, use `deferred()` from `src/test/deferred.ts`.
