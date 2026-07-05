import type { BacktestKpi as BK } from '@/lib/types';

function Kpi({ label, value, suffix, tone, hint }: { label: string; value: string; suffix?: string; tone?: 'up' | 'down'; hint?: string }) {
  const cls = tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : 'text-[var(--color-text)]';
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)]">{label}</span>
      <span className={`num text-[1.6rem] font-semibold leading-none ${cls}`}>
        {value}
        {suffix && <span className="text-[0.9rem]">{suffix}</span>}
      </span>
      {hint && <span className="text-xs text-[var(--color-text-muted)]">{hint}</span>}
    </div>
  );
}

export default function BacktestKpi({ kpi }: { kpi: BK }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">回测指标</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">近 1 年</span>
      </div>
      <div className="p-5 grid grid-cols-2 gap-5">
        <Kpi label="年化收益" value={kpi.annualReturn?.toFixed(2) ?? '—'} suffix="%" tone="up"
          hint={kpi.outperformPct != null ? `跑赢${kpi.benchmark ?? '基准'} +${(kpi.outperformPct as number).toFixed(1)}%` : undefined} />
        <Kpi label="最大回撤" value={kpi.maxDrawdown?.toFixed(2) ?? '—'} suffix="%" tone="down"
          hint="极端值" />
        <Kpi label="波动率" value={kpi.volatility?.toFixed(2) ?? '—'} suffix="%"
          hint="高于同类中位" />
        <Kpi label="夏普比率" value={kpi.sharpe?.toFixed(2) ?? '—'}
          hint="风险调整收益偏弱" />
      </div>
    </div>
  );
}
