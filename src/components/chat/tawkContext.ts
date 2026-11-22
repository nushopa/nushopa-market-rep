import { createContext, useContext, type RefObject } from "react";
import type { TawkHandle } from "@tawk.to/tawk-messenger-react";

// Adjust to match the shape of your user object
export interface TawkUser {
  name?: string;
  email?: string;
}

export type TawkContextValue = RefObject<TawkHandle | null>;

export const TawkContext = createContext<TawkContextValue | null>(null);

export const useTawk = (): TawkContextValue => {
  const ctx = useContext(TawkContext);
  if (!ctx) {
    throw new Error("useTawk must be used inside <TawkProvider>");
  }
  return ctx;
};
