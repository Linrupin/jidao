'use client';
import { useRouter } from 'next/navigation';
import { usePortfolioStore } from '@/lib/store';
import { RiskBadge } from '@/components/ui';
import type { FundItem } from '@/lib/api';

const TYPE_TAG: Record<string, string> = {
  stock: 'bg-down-bg/50 text-down',
  mix: 'bg-accent-lighter/40 text-accent',
  bond: 'bg-up-bg/50 text-up',
  index: 'bg-primary-100 text-primary',
  qdii: 'bg-primary-100 text-primary',
  money: 'bg-up-bg/50 text-up',
};

function retColor(v?: number | null) {
  if (v === undefined || v === null) return '';
  if (v > 0) return 'text-up';
  if (v < 0) return 'text-down';
  return 'text-flat';
}

function fmtPct(v?: number | null): string {
  if (v === undefined || v === null) return '—';
  return `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
}

function fmtPctAbs(v?: number | null): string {
  if (v === undefined || v === null) return '—';
  return `${v.toFixed(2)}%`;
}

export default function FundTable({ rows }: { rows: FundItem[] }) {
  const router = useRouter();
  const addHolding = usePortfolioStore((s) => s.addHolding);

  const addAndGo = (f: FundItem) => {
    addHolding({ code: f.code, name: f.name, amount: 10000 });
    router.push('/report');
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[var(--color-surface-2)] border-b border-[var(--color-border)]">
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-left min-w-[200px]">基金代码 / 名称</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">最新净值</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">日收益</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">近1年</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">成立来</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">夏普比率</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">最大回撤</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-center">风险</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-4 py-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.code} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-2)] transition-colors">
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="num text-xs text-[var(--color-text-subtle)]">{f.code}</span>
                      {f.typeName && (
                        <span className={`inline-flex items-center px-1.5 py-px rounded-[2px] text-[0.625rem] font-medium ${TYPE_TAG[f.type ?? 'mix'] ?? 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)]'}`}>
                          {f.typeName}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-[var(--color-text)] font-medium truncate">{f.name}</span>
                  </div>
                </td>
                <td className="num px-4 py-3 text-right text-sm text-[var(--color-text)] whitespace-nowrap">{f.nav !== null && f.nav !== undefined ? f.nav.toFixed(4) : '—'}</td>
                <td className={`num px-4 py-3 text-right text-sm whitespace-nowrap ${retColor(f.dailyReturn)}`}>
                  {fmtPct(f.dailyReturn)}
                </td>
                <td className={`num px-4 py-3 text-right text-sm font-semibold whitespace-nowrap ${retColor(f.oneYearReturn)}`}>
                  {fmtPct(f.oneYearReturn)}
                </td>
                <td className={`num px-4 py-3 text-right text-sm whitespace-nowrap ${retColor(f.setupReturn)}`}>
                  {fmtPct(f.setupReturn)}
                </td>
                <td className="num px-4 py-3 text-right text-sm text-[var(--color-text)] whitespace-nowrap">{f.sharpe !== null && f.sharpe !== undefined ? f.sharpe.toFixed(2) : '—'}</td>
                <td className={`num px-4 py-3 text-right text-sm whitespace-nowrap ${retColor(f.maxDrawdown)}`}>
                  {fmtPctAbs(f.maxDrawdown)}
                </td>
                <td className="px-4 py-3 text-center"><RiskBadge level={f.risk5Level ?? undefined} /></td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => addAndGo(f)}
                    aria-label="加入分析"
                    className="inline-flex items-center gap-1 h-7 px-2.5 bg-primary text-white border-none rounded-[4px] text-xs font-medium cursor-pointer hover:bg-primary-800 transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 5v14" /><path d="M5 12h14" />
                    </svg>
                    加入分析
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-sm text-[var(--color-text-subtle)]">
                  没有符合条件的基金
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
