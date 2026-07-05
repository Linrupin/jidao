// 通用 UI 组件
import type { ReactNode } from 'react';

export function RiskBadge({ level }: { level?: number }) {
  // risk5Level: 1-5
  const map: Record<number, { label: string; cls: string }> = {
    1: { label: '低', cls: 'bg-up-bg text-up' },
    2: { label: '中低', cls: 'bg-up-bg text-up' },
    3: { label: '中', cls: 'bg-accent-lighter/30 text-accent' },
    4: { label: '中高', cls: 'bg-down-bg text-down' },
    5: { label: '高', cls: 'bg-down-bg text-down' },
  };
  const it = map[level ?? 3] ?? map[3];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-[0.6875rem] font-medium whitespace-nowrap ${it.cls}`}>
      {it.label}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function CardHead({
  title,
  hint,
  right,
}: {
  title: ReactNode;
  hint?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
      <div className="flex items-baseline gap-2 min-w-0">
        <h3 className="text-[1.0625rem] font-semibold leading-[1.4] text-[var(--color-text)] m-0">{title}</h3>
        {hint ? <span className="text-xs text-[var(--color-text-subtle)] whitespace-nowrap">· {hint}</span> : null}
      </div>
      {right}
    </div>
  );
}

export function Num({ value, pct, className = '' }: { value: number; pct?: boolean; className?: string }) {
  const sign = pct && value > 0 ? '+' : '';
  const txt = pct ? `${sign}${value.toFixed(2)}%` : value.toLocaleString('en-US');
  const color = pct && value > 0 ? 'text-up' : pct && value < 0 ? 'text-down' : '';
  return <span className={`num ${color} ${className}`}>{txt}</span>;
}
