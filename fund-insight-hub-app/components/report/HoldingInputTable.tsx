'use client';
import { usePortfolioStore, weightOf, totalAmount } from '@/lib/store';

function fmtNum(n: number) {
  return n.toLocaleString('en-US');
}

export default function HoldingInputTable() {
  const { holdings, removeHolding, updateAmount } = usePortfolioStore();
  const total = totalAmount(holdings);

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">我的持仓</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">
          共 <span className="num text-[var(--color-text)]">{holdings.length}</span> 只 · 可编辑金额后重新生成报告
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[var(--color-surface-2)] border-b border-[var(--color-border)]">
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left" style={{ width: 110 }}>基金代码</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left">基金名称</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 130 }}>投入金额(元)</th>
              <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 90 }}>占比</th>
              <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 90 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((h) => (
              <tr key={h.code} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-2)] transition-colors">
                <td className="px-5 py-3">
                  <span className="num text-sm text-[var(--color-text)] bg-[var(--color-surface-2)] px-2 py-0.5 rounded-[4px]">{h.code}</span>
                </td>
                <td className="px-5 py-3 text-sm text-[var(--color-text)]">{h.name ?? '—'}</td>
                <td className="num px-5 py-3 text-right">
                  <input
                    type="number"
                    value={h.amount}
                    onChange={(e) => updateAmount(h.code, Number(e.target.value) || 0)}
                    className="w-[110px] text-right num text-sm text-[var(--color-text)] bg-transparent border border-transparent rounded-[4px] px-2 py-1 hover:border-[var(--color-border)] focus:border-primary focus:outline-none"
                  />
                </td>
                <td className="num px-5 py-3 text-right text-sm text-[var(--color-text-muted)]">
                  {(weightOf(holdings, h.code) * 100).toFixed(1)}%
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => removeHolding(h.code)}
                    aria-label={`删除 ${h.name}`}
                    className="inline-flex items-center gap-1 text-xs text-[var(--color-text-subtle)] hover:text-down border border-[var(--color-border)] hover:border-down rounded-[4px] px-2 py-1 transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14h10l1-14" />
                    </svg>
                    删除
                  </button>
                </td>
              </tr>
            ))}
            {holdings.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-[var(--color-text-subtle)]">
                  暂无持仓，请添加基金
                </td>
              </tr>
            )}
          </tbody>
          {holdings.length > 0 && (
            <tfoot>
              <tr className="bg-[var(--color-surface-2)] border-t-2 border-[var(--color-border-strong)]">
                <td className="px-5 py-3 text-sm font-semibold text-[var(--color-text)]" colSpan={2}>合计</td>
                <td className="num px-5 py-3 text-right text-sm font-semibold text-[var(--color-text)]">{fmtNum(total)}</td>
                <td className="num px-5 py-3 text-right text-sm font-semibold text-[var(--color-text)]">100%</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
