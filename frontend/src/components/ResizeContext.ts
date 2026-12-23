import { createContext, type ReactNode } from "react";

// A split can contain multiple stacked cards, each with its own right edge.
export const WidthHandle = createContext<ReactNode>(null);
// Nested tables mount their height control on the enclosing card.
export const CardSurface = createContext<HTMLDivElement | null>(null);
