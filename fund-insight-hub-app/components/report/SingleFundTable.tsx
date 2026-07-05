import type { FundPerformance } from '@/lib/types';

function retColor(v?: number) {
  if (v === undefined) return '';
  if (v > 0) return 'text-up';
  if (v < 0) return 'text-down';
  return 'text-flat';
}

export default function SingleFundTable({ rows }: { rows: FundPerformance[] }) {
  const now = new Date();
  const cutoff = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">单基金业绩拆解（近 1 年）</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">数据截止 {cutoff}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[var(--color-surface-2)] border-b border-[var(--color-border)]">
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left" style={{ width: 110 }}>基金代码</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left">基金名称</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left" style={{ width: 90 }}>类型</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 80 }}>权重</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 110 }}>近1年收益</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 90 }}>波动率</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 100 }}>最大回撤</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 70 }}>夏普</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left" style={{ width: 100 }}>同类分位</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-2)] transition-colors">
                <td className="px-5 py-3">
                  <span className="num text-sm text-[var(--color-text)] bg-[var(--color-surface-2)] px-2 py-0.5 rounded-[4px]">{r.code}</span>
                </td>
                <td className="px-5 py-3 text-sm text-[var(--color-text)]">{r.name ?? '—'}</td>
                <td className="px-5 py-3 text-xs text-[var(--color-text-muted)]">{r.type ?? '—'}</td>
                <td className="num px-5 py-3 text-right text-sm text-[var(--color-text-muted)]">
                  {r.weight != null ? `${((r.weight as number) * 100).toFixed(1)}%` : '—'}
                </td>
                <td className={`num px-5 py-3 text-right text-sm font-semibold ${retColor(r.oneYearReturn ?? undefined)}`}>
                  {r.oneYearReturn != null ? `${(r.oneYearReturn as number) > 0 ? '+' : ''}${(r.oneYearReturn as number).toFixed(2)}%` : '—'}
                </td>
                <td className="num px-5 py-3 text-right text-sm text-[var(--color-text)]">
                  {r.volatility != null ? `${(r.volatility as number).toFixed(2)}%` : '—'}
                </td>
                <td className={`num px-5 py-3 text-right text-sm ${retColor(r.maxDrawdown ?? undefined)}`}>
                  {r.maxDrawdown != null ? `${(r.maxDrawdown as number).toFixed(2)}%` : '—'}
                </td>
                <td className="num px-5 py-3 text-right text-sm text-[var(--color-text)]">
                  {r.sharpe != null ? (r.sharpe as number).toFixed(2) : '—'}
                </td>
                <td className="px-5 py-3 text-xs text-[var(--color-text-muted)]">
                  {r.percentile !== undefined ? `前 ${r.percentile}%` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
