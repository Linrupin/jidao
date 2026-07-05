'use client';

import { useEffect, useState } from 'react';
import { getMarketQuotations, type MarketIndex as ApiMarketIndex } from '@/lib/api';

// 显示用的行情条目：API 返回的 price 对应显示的 value
interface TickerItem {
  name: string;
  value: number;
  changePct: number;
}

function chgClass(pct: number) {
  if (pct > 0) return 'bg-[#16A085] text-white';
  if (pct < 0) return 'bg-[#C0392B] text-white';
  return 'bg-[#7F8C8D] text-white';
}
function fmtPct(pct: number) {
  const s = pct > 0 ? '+' : '';
  return `${s}${pct.toFixed(2)}%`;
}

export default function MarketTicker() {
  const [items, setItems] = useState<TickerItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const resp = await getMarketQuotations();
        if (cancelled) return;
        // 过滤掉无价格或无涨跌幅的条目，并将 API 字段映射到显示字段
        const mapped: TickerItem[] = (resp.items || [])
          .filter((it: ApiMarketIndex) => it.price != null && it.changePct != null)
          .map((it: ApiMarketIndex) => ({
            name: it.name,
            value: it.price as number,
            changePct: it.changePct as number,
          }));
        setItems(mapped);
      } catch (err) {
        // 拉取失败时保持空数组，避免阻塞页面
        console.error('[MarketTicker] 拉取行情失败:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="h-9 bg-primary text-white flex items-center gap-0 px-4 overflow-x-auto overflow-y-hidden whitespace-nowrap no-scrollbar border-b border-[#1E4A7A]">
      {loading && items.length === 0 ? (
        <span className="text-xs text-[#CFDAE8] tracking-[0.04em] px-2">行情加载中…</span>
      ) : (
        items.map((it) => (
          <div
            key={it.name}
            className="inline-flex items-baseline gap-1.5 px-[18px] border-r border-white/10 text-xs last:border-r-0"
          >
            <span className="font-medium text-[#CFDAE8] tracking-[0.01em]">{it.name}</span>
            <span className="num font-medium text-white">
              {it.value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`num text-[11px] font-medium px-[5px] py-px rounded-[4px] ${chgClass(it.changePct)}`}>
              {fmtPct(it.changePct)}
            </span>
          </div>
        ))
      )}
      <span className="ml-auto pl-3 inline-flex items-center gap-1.5 text-[11px] text-[#CFDAE8] tracking-[0.04em]">
        <span className="fi-pulse-dot" />
        <span>实时 · 16:00 EST</span>
      </span>
    </div>
  );
}
