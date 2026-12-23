import { createContext, useContext } from "react";

/** A context for compound parts that explains itself when a part is misplaced. */
export function createRequiredContext<T>(message: string) {
  const Context = createContext<T | null>(null);
  const useRequired = (): T => {
    const value = useContext(Context);
    if (value === null) throw new Error(message);
    return value;
  };
  return [Context.Provider, useRequired] as const;
}
