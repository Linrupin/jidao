'use client';
import { useState, useEffect, useRef } from 'react';
import { searchFunds, type FundItem } from '@/lib/api';
import { RiskBadge } from '@/components/ui';

const TYPE_TAG: Record<string, string> = {
  stock: 'bg-down-bg/50 text-down',
  mix: 'bg-accent-lighter/40 text-accent',
  bond: 'bg-up-bg/50 text-up',
  index: 'bg-primary-100 text-primary',
  qdii: 'bg-primary-100 text-primary',
  money: 'bg-up-bg/50 text-up',
};

const TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: '全部类型' },
  { value: 'stock', label: '股票型' },
  { value: 'mix', label: '混合型' },
  { value: 'bond', label: '债券型' },
  { value: 'index', label: '指数型' },
  { value: 'qdii', label: 'QDII' },
  { value: 'money', label: '货币型' },
];

const RISK_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: '全部风险' },
  { value: 'low', label: '低风险' },
  { value: 'mlow', label: '中低风险' },
  { value: 'mid', label: '中风险' },
  { value: 'mhigh', label: '中高风险' },
  { value: 'high', label: '高风险' },
];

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

interface Props {
  open: boolean;
  onClose: () => void;
  onAdd: (fund: FundItem) => void;
  /** 已添加的基金代码集合，用于在列表里禁用/标记已添加 */
  existingCodes?: string[];
}

/**
 * 基金搜索弹窗
 * - 支持关键词（代码/名称）输入 + 类型 + 风险筛选
 * - 输入 debounce 300ms 后自动搜索
 * - 点击结果项即调用 onAdd
 */
export default function FundSearchModal({ open, onClose, onAdd, existingCodes = [] }: Props) {
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState('all');
  const [risk, setRisk] = useState('all');
  const [results, setResults] = useState<FundItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 打开弹窗时自动聚焦输入框 + 重置状态
  useEffect(() => {
    if (open) {
      setKeyword('');
      setType('all');
      setRisk('all');
      setResults([]);
      setError(null);
      // 等一帧让 input 渲染完
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // ESC 关闭
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    // 锁定背景滚动
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  // keyword / type / risk 变化时 debounce 搜索
  useEffect(() => {
    if (!open) return;
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      doSearch();
    }, 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyword, type, risk, open]);

  async function doSearch() {
    const currentId = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const params: Parameters<typeof searchFunds>[0] = {
        keyword: keyword.trim() || undefined,
        type,
        risk,
        sort: 'oneYearReturn',
        order: 'desc',
        page: 1,
        size: 30,
      };
      const res = await searchFunds(params);
      if (currentId !== reqId.current) return;
      setResults(res.items ?? []);
    } catch (e) {
      if (currentId !== reqId.current) return;
      setError(e instanceof Error ? e.message : '搜索失败，请稍后重试');
      setResults([]);
    } finally {
      if (currentId === reqId.current) setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[8vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="搜索基金"
    >
      {/* 遮罩 */}
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* 弹窗主体 */}
      <div className="relative w-full max-w-[720px] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-[var(--shadow-lg)] flex flex-col max-h-[80vh]">
        {/* 头部：搜索输入 */}
        <div className="px-5 pt-5 pb-4 border-b border-[var(--color-border)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">
              搜索基金
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="w-8 h-8 grid place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-2)] rounded-md transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6L6 18" /><path d="M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-subtle)]"
              width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              placeholder="输入基金代码或名称，如 001606 / 农银"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full h-[42px] pl-10 pr-3 bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md text-sm text-[var(--color-text)] outline-none focus:border-primary transition-colors"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label="清空"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 grid place-items-center text-[var(--color-text-subtle)] hover:text-[var(--color-text)] rounded transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6L6 18" /><path d="M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* 筛选条 */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="h-8 px-2 bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-[4px] text-xs text-[var(--color-text)] outline-none focus:border-primary cursor-pointer"
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <select
              value={risk}
              onChange={(e) => setRisk(e.target.value)}
              className="h-8 px-2 bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-[4px] text-xs text-[var(--color-text)] outline-none focus:border-primary cursor-pointer"
            >
              {RISK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <span className="ml-auto text-xs text-[var(--color-text-subtle)]">
              {loading ? '搜索中…' : `共 ${results.length} 条结果`}
            </span>
          </div>
        </div>

        {/* 结果列表（可滚动） */}
        <div className="flex-1 overflow-y-auto">
          {error ? (
            <div className="px-5 py-10 text-center text-sm text-[var(--color-down)]">{error}</div>
          ) : loading && results.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[var(--color-text-muted)]">
              <svg className="animate-spin inline-block mb-2" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
              <div>正在搜索基金…</div>
            </div>
          ) : results.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[var(--color-text-subtle)]">
              {keyword || type !== 'all' || risk !== 'all'
                ? '没有符合条件的基金，试试其他关键词或筛选'
                : '输入基金代码或名称开始搜索'}
            </div>
          ) : (
            <ul className="m-0 p-0 list-none">
              {results.map((f) => {
                const added = existingCodes.includes(f.code);
                return (
                  <li
                    key={f.code}
                    className="border-b border-[var(--color-border)] last:border-b-0"
                  >
                    <button
                      type="button"
                      disabled={added}
                      onClick={() => onAdd(f)}
                      className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-[var(--color-surface-2)] transition-colors disabled:cursor-not-allowed disabled:opacity-60 group"
                    >
                      {/* 左侧：代码 + 名称 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="num text-xs text-[var(--color-text-subtle)]">{f.code}</span>
                          {f.typeName && (
                            <span className={`inline-flex items-center px-1.5 py-px rounded-[2px] text-[0.625rem] font-medium ${TYPE_TAG[f.type ?? 'mix'] ?? 'bg-[var(--color-surface-2)] text-[var(--color-text-muted)]'}`}>
                              {f.typeName}
                            </span>
                          )}
                          <RiskBadge level={f.risk5Level ?? undefined} />
                        </div>
                        <div className="text-sm text-[var(--color-text)] font-medium truncate">{f.name}</div>
                      </div>
                      {/* 右侧：关键指标 */}
                      <div className="flex items-center gap-5 shrink-0">
                        <div className="text-right">
                          <div className="text-[0.625rem] text-[var(--color-text-subtle)] uppercase tracking-wide">最新净值</div>
                          <div className="num text-sm text-[var(--color-text)]">
                            {f.nav !== null && f.nav !== undefined ? f.nav.toFixed(4) : '—'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[0.625rem] text-[var(--color-text-subtle)] uppercase tracking-wide">近1年</div>
                          <div className={`num text-sm font-semibold ${retColor(f.oneYearReturn)}`}>
                            {fmtPct(f.oneYearReturn)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[0.625rem] text-[var(--color-text-subtle)] uppercase tracking-wide">最大回撤</div>
                          <div className={`num text-sm ${retColor(f.maxDrawdown)}`}>
                            {f.maxDrawdown !== null && f.maxDrawdown !== undefined ? `${f.maxDrawdown.toFixed(2)}%` : '—'}
                          </div>
                        </div>
                        {/* 操作按钮 */}
                        {added ? (
                          <span className="inline-flex items-center gap-1 h-7 px-2.5 bg-[var(--color-surface-2)] text-[var(--color-text-subtle)] rounded-[4px] text-xs font-medium">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            已添加
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 h-7 px-2.5 bg-primary text-white rounded-[4px] text-xs font-medium group-hover:bg-primary-800 transition-colors">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 5v14" /><path d="M5 12h14" />
                            </svg>
                            添加
                          </span>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 底部提示 */}
        <div className="px-5 py-3 border-t border-[var(--color-border)] text-xs text-[var(--color-text-subtle)] flex items-center justify-between">
          <span>按 ESC 关闭</span>
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-md text-xs font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
