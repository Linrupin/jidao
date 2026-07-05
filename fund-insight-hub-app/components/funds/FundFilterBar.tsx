'use client';

const TYPE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'stock', label: '股票型' },
  { value: 'mix', label: '混合型' },
  { value: 'bond', label: '债券型' },
  { value: 'index', label: '指数型' },
  { value: 'qdii', label: 'QDII' },
  { value: 'money', label: '货币' },
];
const SIZE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'lt2', label: '<2亿' },
  { value: '2-10', label: '2-10亿' },
  { value: '10-50', label: '10-50亿' },
  { value: 'gt50', label: '>50亿' },
];
const RISK_OPTIONS = [
  { value: 'all', label: '全部', level: 0 },
  { value: 'low', label: '低风险', level: 1 },
  { value: 'mlow', label: '中低', level: 2 },
  { value: 'mid', label: '中', level: 3 },
  { value: 'mhigh', label: '中高', level: 4 },
  { value: 'high', label: '高风险', level: 5 },
];
const RETURN_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'lt10', label: '<10%' },
  { value: '10-30', label: '10-30%' },
  { value: '30-50', label: '30-50%' },
  { value: 'gt50', label: '>50%' },
];
const SORT_OPTIONS = [
  { value: 'oneYearReturn', label: '近1年收益' },
  { value: 'sharpe', label: '夏普比率' },
  { value: 'maxDrawdown', label: '最大回撤' },
  { value: 'nav', label: '最新净值' },
];

export interface FundFilter {
  type: string;
  size: string;
  risk: string;
  ret: string;
  keyword: string;
  sort: string;
  order: 'asc' | 'desc';
}

export default function FundFilterBar({
  filter,
  onChange,
  total,
}: {
  filter: FundFilter;
  onChange: (f: FundFilter) => void;
  total: number;
}) {
  const set = (patch: Partial<FundFilter>) => onChange({ ...filter, ...patch });

  return (
    <section aria-label="基金筛选" className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm p-4 mb-5 flex flex-col gap-3">
      {/* Row 1: 类型 + 规模 */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <ChipGroup label="类型" options={TYPE_OPTIONS} value={filter.type} onPick={(v) => set({ type: v })} />
        <ChipGroup label="规模" options={SIZE_OPTIONS} value={filter.size} onPick={(v) => set({ size: v })} />
      </div>

      {/* Row 2: 风险 + 收益 */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <ChipGroup label="风险" options={RISK_OPTIONS.map(r => ({ value: r.value, label: r.label }))} value={filter.risk} onPick={(v) => set({ risk: v })} />
        <ChipGroup label="收益" options={RETURN_OPTIONS} value={filter.ret} onPick={(v) => set({ ret: v })} />
      </div>

      {/* Row 3: 搜索 + 排序 */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <span className="text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)]">关键词</span>
          <div className="flex-1 flex items-center h-9 px-2.5 border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] focus-within:border-primary">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-subtle)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
              <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={filter.keyword}
              onChange={(e) => set({ keyword: e.target.value })}
              placeholder="基金代码 / 名称 / 基金公司"
              aria-label="关键词搜索"
              className="flex-1 ml-2 bg-transparent text-sm text-[var(--color-text)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)]">排序</span>
          <select
            value={filter.sort}
            onChange={(e) => set({ sort: e.target.value })}
            className="h-9 px-3 border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-sm text-[var(--color-text)] focus:outline-none focus:border-primary"
          >
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            type="button"
            onClick={() => set({ order: filter.order === 'desc' ? 'asc' : 'desc' })}
            aria-label="切换排序方向"
            title={filter.order === 'desc' ? '降序' : '升序'}
            className="w-9 h-9 inline-flex items-center justify-center border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{ transform: filter.order === 'asc' ? 'rotate(180deg)' : 'none' }}
            >
              <path d="M12 5v14" /><path d="M19 12l-7 7-7-7" />
            </svg>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChange({ type: 'all', size: 'all', risk: 'all', ret: 'all', keyword: '', sort: 'oneYearReturn', order: 'desc' })}
            className="h-9 px-3 inline-flex items-center gap-1.5 border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-xs text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" />
            </svg>
            重置
          </button>
          <span className="text-xs text-[var(--color-text-muted)]">共 <strong className="num text-[var(--color-text)]">{total.toLocaleString('en-US')}</strong> 只基金</span>
        </div>
      </div>
    </section>
  );
}

function ChipGroup({ label, options, value, onPick }: { label: string; options: { value: string; label: string }[]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)]">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onPick(o.value)}
            className={`h-7 px-2.5 inline-flex items-center border rounded-[4px] text-xs font-medium transition-colors ${
              value === o.value
                ? 'bg-[#E8EEF4] border-[#7AA0C5] text-primary'
                : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
