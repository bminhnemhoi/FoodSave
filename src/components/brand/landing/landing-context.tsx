"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type LandingLang = "vi" | "en";

interface LandingContextValue {
  lang: LandingLang;
  setLang: (lang: LandingLang) => void;
  toggleLang: () => void;
  donateOpen: boolean;
  donatePresetAmount: number;
  donateSessionKey: number;
  openDonateModal: (amount?: number) => void;
  closeDonateModal: () => void;
}

const LandingContext = createContext<LandingContextValue | null>(null);

const STORAGE_KEY = "foodsave_landing_lang";
const langListeners = new Set<() => void>();

function subscribeLang(listener: () => void) {
  langListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    langListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getLangSnapshot(): LandingLang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}

function getServerLangSnapshot(): LandingLang {
  return "vi";
}

export function LandingProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot);
  const [donateOpen, setDonateOpen] = useState(false);
  const [donatePresetAmount, setDonatePresetAmount] = useState<number>(200_000);
  const [donateSessionKey, setDonateSessionKey] = useState<number>(0);

  const setLang = useCallback((next: LandingLang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in private browsing
    }
    langListeners.forEach((fn) => fn());
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "vi" ? "en" : "vi");
  }, [lang, setLang]);

  const openDonateModal = useCallback((amount?: number) => {
    if (typeof amount === "number" && amount > 0) {
      setDonatePresetAmount(amount);
    }
    setDonateSessionKey((k) => k + 1);
    setDonateOpen(true);
  }, []);

  const closeDonateModal = useCallback(() => {
    setDonateOpen(false);
  }, []);

  return (
    <LandingContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        donateOpen,
        donatePresetAmount,
        donateSessionKey,
        openDonateModal,
        closeDonateModal,
      }}
    >
      {children}
    </LandingContext.Provider>
  );
}

export function useLanding() {
  const ctx = useContext(LandingContext);
  if (!ctx) {
    throw new Error("useLanding must be used inside LandingProvider");
  }
  return ctx;
}
