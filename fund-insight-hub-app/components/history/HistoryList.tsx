'use client';
// 历史报告列表组件 —— 需登录才能查看；每条卡片支持删除（二次确认）
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth/AuthProvider';
import { getReportHistory, deleteReportHistory, type ReportHistoryItem } from '@/lib/api';

// 把 ISO 时间格式化成「YYYY-MM-DD HH:mm」
function fmtDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return iso;
  }
}

export default function HistoryList() {
  const { user, hydrated } = useAuth();
  const [items, setItems] = useState<ReportHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 待删除的报告（用于二次确认弹窗）
  const [pendingDelete, setPendingDelete] = useState<ReportHistoryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getReportHistory();
      setItems(data.items || []);
      setTotal(data.total || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : '加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hydrated) return;
    if (!user) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, user]);

  // 确认删除：调接口 → 从列表移除 → 关闭弹窗
  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteReportHistory(pendingDelete.id);
      setItems((prev) => prev.filter((x) => x.id !== pendingDelete.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setPendingDelete(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除失败');
    } finally {
      setDeleting(false);
    }
  };

  // 未登录：友好提示 + 登录按钮
  if (hydrated && !user) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 px-6 bg-[var(--color-surface)] border border-dashed border-[var(--color-border)] rounded-md">
        <svg className="text-[var(--color-text-subtle)] mb-4" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <h3 className="text-base font-semibold text-[var(--color-text)] m-0 mb-1">请先登录</h3>
        <p className="text-sm text-[var(--color-text-muted)] m-0 mb-5">登录后即可查看历史分析报告</p>
        <Link
          href="/login"
          className="inline-flex items-center h-10 px-5 bg-primary text-white rounded-md text-sm font-semibold hover:bg-[var(--color-primary-tint-2)] transition-colors"
        >
          去登录
        </Link>
      </div>
    );
  }

  // 加载中骨架
  if (loading && items.length === 0) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
        ))}
      </div>
    );
  }

  // 加载错误
  if (error && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md">
        <svg className="text-[var(--color-down)] mb-3" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
        </svg>
        <p className="text-sm text-[var(--color-text)] m-0 mb-3">{error}</p>
        <button
          onClick={load}
          className="inline-flex items-center h-9 px-4 bg-primary text-white rounded-md text-sm font-medium hover:bg-[var(--color-primary-tint-2)] transition-colors"
        >
          重新加载
        </button>
      </div>
    );
  }

  // 空状态
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 px-6 bg-[var(--color-surface)] border border-dashed border-[var(--color-border)] rounded-md">
        <svg className="text-[var(--color-text-subtle)] mb-4" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M9 13h6" />
          <path d="M9 17h4" />
        </svg>
        <h3 className="text-base font-semibold text-[var(--color-text)] m-0 mb-1">还没有历史报告</h3>
        <p className="text-sm text-[var(--color-text-muted)] m-0 mb-5">去生成第一份吧</p>
        <Link
          href="/report"
          className="inline-flex items-center gap-1.5 h-10 px-5 bg-primary text-white rounded-md text-sm font-semibold hover:bg-[var(--color-primary-tint-2)] transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14" /><path d="M5 12h14" />
          </svg>
          生成报告
        </Link>
      </div>
    );
  }

  // 列表渲染
  return (
    <>
      {/* 工具栏：总数 + 刷新 */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-[var(--color-text-muted)] m-0">
          共 <span className="num text-[var(--color-text)] font-semibold">{total}</span> 份报告
        </p>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md text-[0.8125rem] font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary disabled:opacity-60 transition-colors"
        >
          <svg className={loading ? 'animate-spin' : ''} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
          刷新
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="relative bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md p-4 hover:border-primary hover:shadow-[var(--shadow-md)] transition-all group"
          >
            {/* 卡片整体点击区：用 Link 而不是整张卡片做 link，便于里面放删除按钮 */}
            <Link href={`/history/${item.id}`} className="block">
              {/* 标题 */}
              <h3 className="text-[0.9375rem] font-semibold text-[var(--color-text)] m-0 mb-2 line-clamp-2 group-hover:text-primary transition-colors pr-8">
                {item.title || '组合分析报告'}
              </h3>
              {/* 摘要 2 行截断 */}
              {item.summary ? (
                <p className="text-[0.8125rem] leading-relaxed text-[var(--color-text-muted)] m-0 mb-3 line-clamp-2 min-h-[2.6em]">
                  {item.summary}
                </p>
              ) : (
                <p className="text-[0.8125rem] text-[var(--color-text-subtle)] italic m-0 mb-3 min-h-[2.6em]">
                  无摘要
                </p>
              )}
              {/* 时间 */}
              <div className="flex items-center gap-1.5 text-[0.75rem] text-[var(--color-text-subtle)]">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
                </svg>
                <span className="num">{fmtDate(item.created_at)}</span>
              </div>
            </Link>

            {/* 删除按钮：右上角，hover 时显形，阻止冒泡避免触发 Link */}
            <button
              type="button"
              title="删除此报告"
              aria-label="删除此报告"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setPendingDelete(item);
              }}
              className="absolute top-3 right-3 w-7 h-7 grid place-items-center rounded-md text-[var(--color-text-subtle)] opacity-0 group-hover:opacity-100 hover:bg-[var(--color-down-bg)] hover:text-[var(--color-down)] transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" /><path d="M14 11v6" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* 删除确认弹窗 */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4"
          onClick={() => !deleting && setPendingDelete(null)}
        >
          <div
            className="bg-[var(--color-surface)] rounded-[12px] shadow-[var(--shadow-lg)] p-6 w-full"
            style={{ maxWidth: 380 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-3">
              <span className="w-10 h-10 grid place-items-center rounded-full bg-[var(--color-down-bg)] text-[var(--color-down)] shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </span>
              <h3 className="text-[1.0625rem] font-semibold text-[var(--color-text)] m-0">删除这份报告？</h3>
            </div>
            <p className="text-[0.8125rem] text-[var(--color-text-muted)] m-0 mb-5 leading-relaxed">
              删除后将无法恢复该报告及其历史持仓记录。
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deleting}
                className="h-9 px-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[0.8125rem] font-medium text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] disabled:opacity-60 transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="h-9 px-4 rounded-md bg-[var(--color-down)] text-white text-[0.8125rem] font-medium hover:opacity-90 disabled:opacity-60 transition-colors inline-flex items-center gap-1.5"
              >
                {deleting && (
                  <svg className="animate-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
                  </svg>
                )}
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
