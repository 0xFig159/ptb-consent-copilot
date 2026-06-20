import { createContext, useContext, useMemo, type ReactNode } from "react";

interface DemoContextValue {
  demo: boolean;
}

const DemoContext = createContext<DemoContextValue>({ demo: false });

export function DemoProvider({ children }: { children: ReactNode }) {
  const demo = useMemo(
    () => new URLSearchParams(window.location.search).get("demo") === "true",
    []
  );
  return <DemoContext.Provider value={{ demo }}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  return useContext(DemoContext);
}
