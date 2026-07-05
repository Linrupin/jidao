// Zustand store —— 持仓输入 + 筛选状态，持久化到 localStorage
'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Holding } from './types';

interface PortfolioState {
  holdings: Holding[];
  addHolding: (h: Holding) => void;
  removeHolding: (code: string) => void;
  updateAmount: (code: string, amount: number) => void;
  setHoldings: (hs: Holding[]) => void;
  clear: () => void;
}

export const usePortfolioStore = create<PortfolioState>()(
  persist(
    (set) => ({
      holdings: [
        { code: '001606', name: '农银工业4.0混合', amount: 9000 },
        { code: '014915', name: '财通匠心优选一年持有A', amount: 7000 },
        { code: '010870', name: '汇添富稳健鑫添益六个月A', amount: 5000 },
        { code: '021893', name: '易方达中证半导体材料设备ETF联接A', amount: 3000 },
      ],
      addHolding: (h) =>
        set((s) => {
          if (s.holdings.some((x) => x.code === h.code)) return s;
          return { holdings: [...s.holdings, h] };
        }),
      removeHolding: (code) =>
        set((s) => ({ holdings: s.holdings.filter((x) => x.code !== code) })),
      updateAmount: (code, amount) =>
        set((s) => ({
          holdings: s.holdings.map((x) => (x.code === code ? { ...x, amount } : x)),
        })),
      setHoldings: (hs) => set({ holdings: hs }),
      clear: () => set({ holdings: [] }),
    }),
    { name: 'fi-portfolio' }
  )
);

// 计算占比
export function weightOf(holdings: Holding[], code: string): number {
  const total = holdings.reduce((s, h) => s + h.amount, 0);
  if (total === 0) return 0;
  const h = holdings.find((x) => x.code === code);
  return h ? h.amount / total : 0;
}

export function totalAmount(holdings: Holding[]): number {
  return holdings.reduce((s, h) => s + h.amount, 0);
}
