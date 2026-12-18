import { useState, type SetStateAction } from "react";
import { readLayout, saveLayout, type LayoutName } from "@/utils/StorageKeys";

export function useSidebarPreference<T extends boolean | number>(
  id: number | undefined,
  name: Extract<LayoutName, `sidebar.${string}`>,
  fallback: T,
  persist = true,
) {
  const load = () => {
    const raw = persist ? readLayout(id, name) : undefined;
    return {
      id,
      persist,
      value:
        raw == null
          ? fallback
          : ((typeof fallback === "boolean"
              ? raw === "true"
              : Number(raw)) as T),
    };
  };
  const [state, setState] = useState(load);
  if (state.id !== id || state.persist !== persist) setState(load());
  const update = (action: SetStateAction<T>) => {
    const value = typeof action === "function" ? action(state.value) : action;
    setState({ id, persist, value });
    if (persist) saveLayout(id, name, value);
  };
  return [state.value, update] as const;
}
