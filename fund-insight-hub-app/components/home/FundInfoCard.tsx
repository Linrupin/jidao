'use client';
import { useRouter } from 'next/navigation';
import { RiskBadge } from '@/components/ui';
import { usePortfolioStore } from '@/lib/store';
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

/**
 * 基金信息卡片
 * - 展示搜索到的基金的详细信息
 * - 提供「加入组合分析」按钮，点击后跳转 /report
 */
export default function FundInfoCard({ fund }: { fund: FundItem }) {
  const router = useRouter();
  const addHolding = usePortfolioStore((s) => s.addHolding);

  const handleAddToReport = () => {
    addHolding({ code: fund.code, name: fund.name, amount: 10000 });
    router.push('/report');
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden mb-7 animate-[fadeIn_0.25s_ease-out]">
      {/* 头部 */}
      <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--color-border)] bg-[var(--color-surface-2)]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="num text-sm text-[var(--color-text-subtle)] bg-[var(--color-surface)] px-2 py-0.5 rounded-[4px] border border-[var(--color-border)]">
              {fund.code}
            </span>
            {fund.typeName && (
              <span className={`inline-flex items-center px-1.5 py-px rounded-[2px] text-[0.6875rem] font-medium ${TYPE_TAG[fund.type ?? 'mix'] ?? 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)]'}`}>
                {fund.typeName}
              </span>
            )}
            <RiskBadge level={fund.risk5Level ?? undefined} />
          </div>
          <h3 className="text-[1.125rem] font-semibold m-0 text-[var(--color-text)] truncate">
            {fund.name}
          </h3>
          {fund.keywords && (
            <p className="text-xs text-[var(--color-text-muted)] mt-1 m-0 line-clamp-2">
              {fund.keywords}
            </p>
          )}
        </div>
        {fund.url && (
          <a
            href={fund.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1 h-8 px-3 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md text-xs font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            查看详情
          </a>
        )}
      </div>

      {/* 指标网格 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-[var(--color-border)]">
        <Metric label="最新净值" value={fund.nav !== null && fund.nav !== undefined ? fund.nav.toFixed(4) : '—'} sub={fund.navDate || undefined} />
        <Metric label="日收益" value={fmtPct(fund.dailyReturn)} valueClass={retColor(fund.dailyReturn)} />
        <Metric label="近1年收益" value={fmtPct(fund.oneYearReturn)} valueClass={retColor(fund.oneYearReturn)} highlight />
        <Metric label="成立来收益" value={fmtPct(fund.setupReturn)} valueClass={retColor(fund.setupReturn)} />
        <Metric label="夏普比率" value={fund.sharpe !== null && fund.sharpe !== undefined ? fund.sharpe.toFixed(2) : '—'} />
        <Metric label="最大回撤" value={fmtPctAbs(fund.maxDrawdown)} valueClass={retColor(fund.maxDrawdown)} />
      </div>

      {/* 辅助信息 */}
      {(fund.netAsset || fund.rankPct !== null) && (
        <div className="flex flex-wrap items-center gap-4 px-6 py-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
          {fund.netAsset && (
            <span className="inline-flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1v22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
              规模：<span className="num text-[var(--color-text)] font-medium">{fund.netAsset}</span>
            </span>
          )}
          {fund.volatility !== null && fund.volatility !== undefined && (
            <span className="inline-flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              波动率：<span className="num text-[var(--color-text)] font-medium">{fund.volatility.toFixed(2)}%</span>
            </span>
          )}
          {fund.rankPct !== null && fund.rankPct !== undefined && (
            <span className="inline-flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              同类排名：<span className="num text-[var(--color-text)] font-medium">前 {fund.rankPct.toFixed(0)}%</span>
            </span>
          )}
        </div>
      )}

      {/* 操作栏 */}
      <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-2)]">
        <span className="text-xs text-[var(--color-text-muted)] mr-auto">
          点击下方按钮将此基金加入组合分析
        </span>
        <button
          type="button"
          onClick={handleAddToReport}
          className="inline-flex items-center gap-1.5 h-9 px-4 bg-primary text-white rounded-md text-sm font-semibold hover:bg-primary-800 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14" /><path d="M5 12h14" />
          </svg>
          加入组合分析
        </button>
      </div>
    </div>
  );
}

/** 单个指标格 */
function Metric({
  label,
  value,
  sub,
  valueClass = '',
  highlight = false,
}: {
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-[var(--color-surface)] px-5 py-4">
      <div className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] mb-1.5">
        {label}
      </div>
      <div className={`num text-[1.0625rem] font-semibold ${highlight ? 'text-primary' : 'text-[var(--color-text)]'} ${valueClass}`}>
        {value}
      </div>
      {sub && (
        <div className="num text-[0.6875rem] text-[var(--color-text-subtle)] mt-0.5">{sub}</div>
      )}
    </div>
  );
}
