import { useId } from "react";

// A unique prefix for the gradient ids inside one SVG instance. The same icon can render twice
// on a page (hero and product grid), and duplicate ids break gradients when one copy is hidden.
// useId() may contain characters like ":" that are awkward inside url(#…), so keep only safe ones.
export const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, "");
