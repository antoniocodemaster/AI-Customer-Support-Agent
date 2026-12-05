# Client (React) Standards

Applies to everything under `client/`.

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
- One component per file. The file is named after the component (`MessageInput.tsx`).
- Type props with a `type` named `<Component>Props`, declared above the component in the same file.
