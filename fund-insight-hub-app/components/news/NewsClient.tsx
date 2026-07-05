'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import FilterSidebar from '@/components/news/FilterSidebar';
import NewsCard from '@/components/news/NewsCard';
import HotTopicRanking from '@/components/news/HotTopicRanking';
import { searchNews, getNewsCategories } from '@/lib/api';
import type { NewsItem, NewsCategory } from '@/lib/api';

type Filter = { category: string; sentiment: string; keyword: string };

export default function NewsClient() {
  const [filter, setFilter] = useState<Filter>({ category: '全部', sentiment: 'all', keyword: '' });
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [items, setItems] = useState<NewsItem[]>([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<NewsCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 关键词 debounce（300ms）：用 ref 跟踪最新值，避免闭包陈旧
  const debouncedKeyword = useRef(filter.keyword);
  const [appliedKeyword, setAppliedKeyword] = useState(filter.keyword);

  useEffect(() => {
    debouncedKeyword.current = filter.keyword;
    const t = setTimeout(() => setAppliedKeyword(debouncedKeyword.current), 300);
    return () => clearTimeout(t);
  }, [filter.keyword]);

  // 拉取分类列表（仅一次）
  useEffect(() => {
    let alive = true;
    getNewsCategories()
      .then((cats) => {
        if (alive) setCategories(cats || []);
      })
      .catch(() => {
        /* 分类加载失败不阻塞主列表 */
      });
    return () => {
      alive = false;
    };
  }, []);

  // 拉取资讯列表（filter.page / appliedKeyword 变化时触发）
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    const params: { category?: string; keyword?: string; page: number; size: number } = {
      page,
      size: pageSize,
    };
    if (filter.category && filter.category !== '全部') params.category = filter.category;
    if (appliedKeyword && appliedKeyword.trim()) params.keyword = appliedKeyword.trim();

    searchNews(params)
      .then((res) => {
        if (!alive) return;
        setItems(res.items || []);
        setTotal(res.total ?? 0);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : '加载失败');
        setItems([]);
        setTotal(0);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [filter.category, appliedKeyword, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const cur = Math.min(page, totalPages);

  const apply = useCallback((f: Filter) => {
    setFilter(f);
    setPage(1);
  }, []);

  // 分类列表（字符串数组）传给 FilterSidebar
  const categoryNames = categories.map((c) => c.name);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr_240px] gap-5 items-start">
      {/* 左筛选 */}
      <FilterSidebar onApply={apply} categories={categoryNames} />

      {/* 中资讯列表 */}
      <div className="flex flex-col gap-2.5 min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">财经资讯</h2>
          <span className="text-xs text-[var(--color-text-subtle)]">共 <span className="num text-[var(--color-text)]">{total}</span> 条</span>
        </div>

        {/* 加载态 */}
        {loading && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md py-12 text-center text-sm text-[var(--color-text-muted)]">
            加载中…
          </div>
        )}

        {/* 错误态 */}
        {!loading && error && (
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md py-12 text-center text-sm text-[var(--color-text-subtle)]">
            加载失败：{error}
            <button
              type="button"
              onClick={() => setPage((p) => p)}
              className="ml-2 text-primary hover:underline"
            >
              重试
            </button>
          </div>
        )}

        {/* 列表 */}
        {!loading && !error && (
          <div className="flex flex-col gap-2.5 min-w-0">
            {items.map((n) => <NewsCard key={n.id} news={n} />)}
            {items.length === 0 && (
              <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md py-12 text-center text-sm text-[var(--color-text-subtle)]">
                没有符合条件的资讯
              </div>
            )}
          </div>
        )}

        {/* 分页（省略号模式） */}
        {!loading && !error && totalPages > 1 && (() => {
          // 计算要显示的页码：首尾 + 当前页前后2页 + 省略号
          const pages: (number | string)[] = [];
          const add = (p: number | string) => pages.push(p);
          if (totalPages <= 9) {
            for (let i = 1; i <= totalPages; i++) add(i);
          } else {
            add(1);
            if (cur > 4) add('…');
            for (let i = Math.max(2, cur - 2); i <= Math.min(totalPages - 1, cur + 2); i++) add(i);
            if (cur < totalPages - 3) add('…');
            add(totalPages);
          }
          return (
          <div className="flex items-center justify-center gap-1 pt-2 flex-wrap">
            <button
              type="button"
              disabled={cur <= 1}
              onClick={() => setPage(cur - 1)}
              className="h-[30px] min-w-[30px] px-2 inline-flex items-center justify-center border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] rounded-[4px] text-xs hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              上一页
            </button>
            {pages.map((p, idx) =>
              typeof p === 'string' ? (
                <span key={`e${idx}`} className="px-1 text-[var(--color-text-muted)] text-xs">…</span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`h-[30px] min-w-[30px] px-2 inline-flex items-center justify-center border rounded-[4px] num text-xs transition-colors ${
                    p === cur
                      ? 'bg-primary text-white border-primary'
                      : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {p}
                </button>
              )
            )}
            <button
              type="button"
              disabled={cur >= totalPages}
              onClick={() => setPage(cur + 1)}
              className="h-[30px] min-w-[30px] px-2 inline-flex items-center justify-center border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] rounded-[4px] text-xs hover:border-[var(--color-border-strong)] hover:text-[var(--color-text)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              下一页
            </button>
          </div>
          );
        })()}
      </div>

      {/* 右热门分类排行 */}
      <HotTopicRanking categories={categories} />
    </div>
  );
}
