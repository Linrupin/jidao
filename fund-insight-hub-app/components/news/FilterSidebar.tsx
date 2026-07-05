'use client';
import { useState } from 'react';

const SENTIMENTS = [
  { key: 'all', label: '全部', dot: '' },
  { key: 'up', label: '利好', dot: 'bg-up' },
  { key: 'down', label: '利空', dot: 'bg-down' },
  { key: 'flat', label: '中性', dot: 'bg-flat' },
];

export default function FilterSidebar({
  onApply,
  categories = ['全部'],
}: {
  onApply: (f: { category: string; sentiment: string; keyword: string }) => void;
  categories?: string[];
}) {
  const [category, setCategory] = useState('全部');
  const [sentiment, setSentiment] = useState('all');
  const [keyword, setKeyword] = useState('');

  // 始终保证「全部」位于首位
  const cats = ['全部', ...categories.filter((c) => c && c !== '全部')];

  const apply = () => onApply({ category, sentiment, keyword });

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md p-3.5 sticky top-4">
      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[var(--color-border)]">
        <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[var(--color-text)]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          筛选
        </span>
        <button
          type="button"
          onClick={() => { setCategory('全部'); setSentiment('all'); setKeyword(''); }}
          className="bg-none border-none cursor-pointer text-[0.6875rem] text-[var(--color-text-subtle)] hover:text-primary-600 transition-colors"
        >
          重置
        </button>
      </div>

      {/* 关键词 */}
      <div className="mb-4">
        <label className="block text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)] mb-2">关键词</label>
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索资讯"
          className="w-full h-8 px-2.5 text-xs border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-[var(--color-text)] focus:outline-none focus:border-primary"
        />
      </div>

      {/* 分类 */}
      <div className="mb-4">
        <label className="block text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)] mb-2">分类</label>
        <div className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`h-6 px-2 inline-flex items-center gap-1 border rounded-[4px] text-[0.6875rem] font-medium transition-colors ${
                category === c
                  ? 'bg-[#E8EEF4] border-[#7AA0C5] text-primary'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* 情感 */}
      <div className="mb-4">
        <label className="block text-[0.6875rem] font-medium tracking-[0.04em] uppercase text-[var(--color-text-subtle)] mb-2">情感</label>
        <div className="flex flex-col gap-1.5">
          {SENTIMENTS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSentiment(s.key)}
              className={`flex items-center gap-2 h-[26px] px-2 border rounded-[4px] text-xs font-medium transition-colors ${
                sentiment === s.key
                  ? 'bg-[var(--color-surface-2)] border-[var(--color-border-strong)] text-[var(--color-text)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]'
              }`}
            >
              {s.dot && <span className={`w-2 h-2 rounded-full ${s.dot}`} />}
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={apply}
        className="w-full h-[34px] border-none cursor-pointer bg-accent text-white font-semibold text-[0.8125rem] rounded-[4px] inline-flex items-center justify-center gap-1.5 hover:bg-accent-light transition-colors"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
        应用筛选
      </button>
    </div>
  );
}
