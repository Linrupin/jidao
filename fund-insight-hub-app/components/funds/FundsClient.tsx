'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import FundFilterBar, { type FundFilter } from '@/components/funds/FundFilterBar';
import FundTable from '@/components/funds/FundTable';
import { searchFunds, type FundItem } from '@/lib/api';

// 收益区间 → API 参数映射
const RET_RANGE: Record<string, { min?: number; max?: number }> = {
  lt10: { max: 10 },
  '10-30': { min: 10, max: 30 },
  '30-50': { min: 30, max: 50 },
  gt50: { min: 50 },
};

const PAGE_SIZE = 20;

export default function FundsClient() {
  const [filter, setFilter] = useState<FundFilter>({
    type: 'all', size: 'all', risk: 'all', ret: 'all',
    keyword: '', sort: 'oneYearReturn', order: 'desc',
  });
  const [recommendation, setRecommendation] = useState<{ goal: string; horizon: string; risk: string } | null>(null);

  // 服务端分页状态
  const [page, setPage] = useState(1);
  const [data, setData] = useState<FundItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // keyword 单独 debounce 300ms，其余 filter 立即触发
  const [debouncedKeyword, setDebouncedKeyword] = useState(filter.keyword);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqId = useRef(0); // 用于丢弃过期请求

  // 注册后会携带推荐偏好进入本页：将风险偏好转为真实的基金筛选条件。
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('recommend') !== '1') return;
    const risk = params.get('risk');
    const validRisks = new Set(['low', 'mlow', 'mid', 'mhigh', 'high']);
    const selectedRisk = risk && validRisks.has(risk) ? risk : 'mid';
    setFilter((current) => ({ ...current, risk: selectedRisk, sort: 'oneYearReturn', order: 'desc' }));
    setRecommendation({
      goal: params.get('goal') || '资产稳健增值',
      horizon: params.get('horizon') || '3–5 年',
      risk: selectedRisk,
    });
  }, []);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedKeyword(filter.keyword);
    }, 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [filter.keyword]);

  // filter（除 keyword）变化时重置到第 1 页
  useEffect(() => {
    setPage(1);
  }, [filter.type, filter.size, filter.risk, filter.ret, filter.sort, filter.order, debouncedKeyword]);

  // 真正发起请求
  useEffect(() => {
    const retRange = RET_RANGE[filter.ret];
    const params = {
      keyword: debouncedKeyword || undefined,
      type: filter.type,
      risk: filter.risk,
      retMin: retRange?.min,
      retMax: retRange?.max,
      sort: filter.sort,
      order: filter.order,
      page,
      size: PAGE_SIZE,
    };

    const currentId = ++reqId.current;
    setLoading(true);
    setError(null);

    searchFunds(params)
      .then((res) => {
        if (currentId !== reqId.current) return; // 已被后续请求覆盖，丢弃
        setData(res.items ?? []);
        setTotal(res.total ?? 0);
      })
      .catch((err: unknown) => {
        if (currentId !== reqId.current) return;
        setData([]);
        setTotal(0);
        setError(err instanceof Error ? err.message : '数据加载失败，请稍后重试');
      })
      .finally(() => {
        if (currentId !== reqId.current) return;
        setLoading(false);
      });
  }, [filter.type, filter.risk, filter.ret, filter.sort, filter.order, debouncedKeyword, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(page * PAGE_SIZE, total);

  // 生成分页按钮（首尾 + 当前页前后 2 页 + 省略号）
  const pageNumbers = useCallback(() => {
    const delta = 2;
    const range: (number | string)[] = [];
    const left = Math.max(2, page - delta);
    const right = Math.min(totalPages - 1, page + delta);
    range.push(1);
    if (left > 2) range.push('…');
    for (let i = left; i <= right; i++) range.push(i);
    if (right < totalPages - 1) range.push('…');
    if (totalPages > 1) range.push(totalPages);
    return range;
  }, [page, totalPages]);

  return (
    <>
      {recommendation && (
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 rounded-md border border-accent/30 bg-accent/10">
          <div className="w-8 h-8 shrink-0 grid place-items-center rounded-full bg-accent/20 text-accent">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10" /><path d="M18 20V4" /><path d="M6 20v-6" /></svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="m-0 text-sm font-semibold text-[var(--color-text)]">已按你的偏好筛选基金</p>
            <p className="m-0.5 text-xs text-[var(--color-text-muted)]">目标：{recommendation.goal} · 期限：{recommendation.horizon} · 可随时通过筛选器调整</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRecommendation(null);
              setFilter({ type: 'all', size: 'all', risk: 'all', ret: 'all', keyword: '', sort: 'oneYearReturn', order: 'desc' });
              window.history.replaceState({}, '', window.location.pathname);
            }}
            className="text-xs text-primary font-medium hover:underline"
          >
            清除推荐条件
          </button>
        </div>
      )}
      <FundFilterBar filter={filter} onChange={setFilter} total={total} />

      {error && (
        <div className="mb-4 px-4 py-3 rounded-md border border-down/30 bg-down-bg/40 text-sm text-down flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="relative">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--color-surface)]/60 backdrop-blur-[1px] rounded-md">
            <div className="flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm text-sm text-[var(--color-text-muted)]">
              <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              加载中…
            </div>
          </div>
        )}
        <FundTable rows={data} />
      </div>

      {/* 分页器 */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
        <span className="text-xs text-[var(--color-text-muted)]">
          {loading && total === 0
            ? '加载中…'
            : total === 0
              ? '暂无数据'
              : <>显示第 <strong className="num text-[var(--color-text)]">{pageStart.toLocaleString('en-US')}</strong> - <strong className="num text-[var(--color-text)]">{pageEnd.toLocaleString('en-US')}</strong> 条，共 <strong className="num text-[var(--color-text)]">{total.toLocaleString('en-US')}</strong> 条</>}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1 || loading}
            aria-label="上一页"
            className="h-8 px-2.5 inline-flex items-center border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-xs text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[var(--color-border)] disabled:hover:text-[var(--color-text-muted)]"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          {pageNumbers().map((p, idx) =>
            typeof p === 'number' ? (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                disabled={loading}
                className={`num h-8 min-w-[2rem] px-2 inline-flex items-center justify-center border rounded-[4px] text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                  p === page
                    ? 'bg-primary border-primary text-white'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-primary hover:text-primary'
                }`}
              >
                {p}
              </button>
            ) : (
              <span key={`ellipsis-${idx}`} className="px-1 text-xs text-[var(--color-text-subtle)]">…</span>
            )
          )}
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages || loading}
            aria-label="下一页"
            className="h-8 px-2.5 inline-flex items-center border border-[var(--color-border)] rounded-[4px] bg-[var(--color-surface)] text-xs text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[var(--color-border)] disabled:hover:text-[var(--color-text-muted)]"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
