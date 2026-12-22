"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { splitYield, type ProductId, type Rates, type YieldSplit } from "@/lib/real-yield";

type Ctx = {
  rates: Rates;
  amount: number; setAmount: (v: number) => void;
  product: ProductId; setProduct: (v: ProductId) => void;
  days: number; setDays: (v: number) => void;
  split: YieldSplit | null;
};
const RealCtx = createContext<Ctx | null>(null);

/** Valor, aplicação e prazo escolhidos na página: a moeda e a comparação usam a mesma escolha. */
export function RealProvider({ rates, children }: { rates: Rates; children: ReactNode }) {
  const [amount, setAmount] = useState(1000);
  const [product, setProduct] = useState<ProductId>("cdb100");
  const [days, setDays] = useState(365);
  const { cdi, ipca, poupanca, lciTax } = rates;
  const value = useMemo<Ctx>(() => {
    const r = { cdi, ipca, poupanca, lciTax };
    return { rates: r, amount, setAmount, product, setProduct, days, setDays, split: splitYield({ amount, days, product, rates: r }) };
  }, [amount, product, days, cdi, ipca, poupanca, lciTax]);
  return <RealCtx.Provider value={value}>{children}</RealCtx.Provider>;
}

export function useReal() {
  const c = useContext(RealCtx);
  if (!c) throw new Error("useReal fora de RealProvider");
  return c;
}

export const VALORES = [1_000, 5_000, 10_000, 50_000, 100_000];
