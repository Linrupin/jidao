import Link from 'next/link';
import type { FundSummary } from '@/lib/types';
import { RiskBadge } from '@/components/ui';

function retColor(v?: number) {
  if (v === undefined) return '';
  if (v > 0) return 'text-up';
  if (v < 0) return 'text-down';
  return 'text-flat';
}

export default function HotFundTable({ funds }: { funds: FundSummary[] }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden min-w-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">近期热门基金</h3>
          <span className="text-xs text-[var(--color-text-subtle)]">· 近1年表现</span>
        </div>
        <Link href="/funds" className="text-accent no-underline font-medium text-[0.8125rem] shrink-0 hover:opacity-80">
          查看全部 →
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-primary">
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-white px-4 py-[11px] text-left">代码 / 名称</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-white px-4 py-[11px] text-right">最新净值</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-white px-4 py-[11px] text-right">近1年</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-white px-4 py-[11px] text-center">风险</th>
            </tr>
          </thead>
          <tbody>
            {funds.map((f) => (
              <tr key={f.code} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-2)] transition-colors">
                <td className="px-4 py-3 min-w-[180px]">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="num text-xs text-[var(--color-text-subtle)]">{f.code}</span>
                    <span className="text-sm text-[var(--color-text)] font-medium truncate">{f.name}</span>
                  </div>
                </td>
                <td className="num px-4 py-3 text-right text-[var(--color-text)] whitespace-nowrap">
                  {f.nav?.toFixed(4) ?? '—'}
                </td>
                <td className={`num px-4 py-3 text-right font-semibold whitespace-nowrap ${retColor(f.oneYearReturn)}`}>
                  {f.oneYearReturn !== undefined ? `${f.oneYearReturn > 0 ? '+' : ''}${f.oneYearReturn.toFixed(2)}%` : '—'}
                </td>
                <td className="px-4 py-3 text-center">
                  <RiskBadge level={f.risk5Level} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
