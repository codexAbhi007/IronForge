"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createInitialData } from "@/lib/seed";
import { loadData, saveData } from "@/lib/storage";
import type { IronForgeData } from "@/lib/types";

interface IronForgeContextValue {
  data: IronForgeData;

  hydrated: boolean;

  replaceData: (data: IronForgeData) => void;

  resetData: () => void;
}

const IronForgeContext = createContext<IronForgeContextValue | null>(null);

export function IronForgeProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<IronForgeData>(() => {
    if (typeof window !== "undefined") {
      return loadData();
    }
    return createInitialData();
  });

  const [hydrated, setHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const stored = loadData();
    setData(stored);
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    saveData(data);
  }, [data, hydrated]);

  const replaceData = useCallback((nextData: IronForgeData) => {
    setData(nextData);
  }, []);

  const resetData = useCallback(() => {
    setData(createInitialData());
  }, []);

  const value = useMemo(
    () => ({
      data,
      hydrated,
      replaceData,
      resetData,
    }),
    [data, hydrated, replaceData, resetData],
  );

  return (
    <IronForgeContext.Provider value={value}>
      {children}
    </IronForgeContext.Provider>
  );
}

export function useIronForge() {
  const context = useContext(IronForgeContext);

  if (!context) {
    throw new Error("useStarke must be used inside StarkeProvider");
  }

  return context;
}

export const StarkeProvider = IronForgeProvider;
export const useStarke = useIronForge;
