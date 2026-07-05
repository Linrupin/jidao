'use client';
// 历史报告详情组件 —— 复用报告渲染组件呈现历史快照
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getReportHistoryDetail, deleteReportHistory, type ReportHistoryDetail } from '@/lib/api';
import RadarScoreCard from '@/components/report/RadarScoreCard';
import BacktestKpi from '@/components/report/BacktestKpi';
import AssetPie from '@/components/report/AssetPie';
import CorrelationHeatmap from '@/components/report/CorrelationHeatmap';
import SingleFundTable from '@/components/report/SingleFundTable';
import AdviceCard from '@/components/report/AdviceCard';

// ISO 时间 → YYYY-MM-DD HH:mm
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

export default function HistoryDetail({ id }: { id: number }) {
  const router = useRouter();
  const [detail, setDetail] = useState<ReportHistoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 删除确认弹窗
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getReportHistoryDetail(id);
        if (!cancelled) setDetail(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : '加载失败');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // 确认删除 → 调接口 → 跳回列表
  const doDelete = async () => {
    setDeleting(true);
    try {
      await deleteReportHistory(id);
      router.push('/history');
    } catch (e) {
      setDeleting(false);
      setConfirmDelete(false);
      setError(e instanceof Error ? e.message : '删除失败');
    }
  };

  // 加载中骨架
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
        <div className="h-48 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="h-64 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
          <div className="h-64 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
          <div className="h-64 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md animate-pulse" />
        </div>
      </div>
    );
  }

  // 加载错误
  if (error && !detail) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md">
        <svg className="text-[var(--color-down)] mb-3" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
        </svg>
        <p className="text-sm text-[var(--color-text)] m-0 mb-4">{error}</p>
        <Link
          href="/history"
          className="inline-flex items-center h-9 px-4 bg-primary text-white rounded-md text-sm font-medium hover:bg-[var(--color-primary-tint-2)] transition-colors"
        >
          返回列表
        </Link>
      </div>
    );
  }

  if (!detail) return null;
  const { report, holdings, title, created_at, summary } = detail;

  return (
    <>
      {/* 顶部操作条 */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={() => router.push('/history')}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md text-[0.8125rem] font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          返回列表
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[var(--color-surface)] border border-[var(--color-down)]/40 rounded-md text-[0.8125rem] font-medium text-[var(--color-down)] hover:bg-[var(--color-down-bg)] transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" /><path d="M14 11v6" />
            <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
          </svg>
          删除此报告
        </button>
      </div>

      {/* 报告头：标题 + 时间 */}
      <section className="mb-5">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm p-5">
          <h1 className="text-[1.375rem] font-semibold m-0 text-[var(--color-text)] leading-tight">
            {title || '组合分析报告'}
          </h1>
          <div className="flex items-center gap-1.5 mt-2 text-[0.8125rem] text-[var(--color-text-muted)]">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
            </svg>
            <span className="num">生成于 {fmtDate(created_at)}</span>
          </div>
          {summary && (
            <p className="text-sm leading-relaxed text-[var(--color-text)] m-0 mt-3 pt-3 border-t border-[var(--color-border)]">
              {summary}
            </p>
          )}
        </div>
      </section>

      {/* 当时持仓列表 */}
      {holdings && holdings.length > 0 && (
        <section className="mb-5">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--color-border)]">
              <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">当时持仓</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[var(--color-surface-2)] border-b border-[var(--color-border)]">
                    <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left" style={{ width: 110 }}>基金代码</th>
                    <th className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-left">基金名称</th>
                    <th className="num text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)] px-5 py-3 text-right" style={{ width: 130 }}>投入金额(元)</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h, i) => (
                    <tr key={`${h.code}-${i}`} className="border-b last:border-b-0 border-[var(--color-border)]">
                      <td className="px-5 py-3 text-[0.875rem] num text-[var(--color-text)]">{h.code}</td>
                      <td className="px-5 py-3 text-[0.875rem] text-[var(--color-text)]">{h.name || '-'}</td>
                      <td className="px-5 py-3 text-[0.875rem] num text-[var(--color-text)] text-right">
                        {h.amount.toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 报告渲染 —— 复用现有组件 */}
      {report && (
        <>
          {/* 组合总评 */}
          {report.summary && (
            <section className="mb-5">
              <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm p-5">
                <div className="flex items-center gap-2 mb-3">
                  <svg className="text-primary" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2 L15 8.5 L22 9.3 L17 14.2 L18.2 21 L12 17.8 L5.8 21 L7 14.2 L2 9.3 L9 8.5 Z" />
                  </svg>
                  <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">AI 组合总评</h2>
                </div>
                <p className="text-sm leading-relaxed text-[var(--color-text)] m-0">{report.summary}</p>
              </div>
            </section>
          )}

          {/* 诊断三栏 */}
          {report.radar && (
            <section className="mb-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
              <RadarScoreCard radar={report.radar} />
              {report.backtest && <BacktestKpi kpi={report.backtest} />}
              {report.asset && <AssetPie asset={report.asset} />}
            </section>
          )}

          {/* 相关性 */}
          {report.correlation && (
            <section className="mb-5">
              <CorrelationHeatmap corr={report.correlation} />
            </section>
          )}

          {/* 单基金业绩 */}
          {report.performances && report.performances.length > 0 && (
            <section className="mb-5">
              <SingleFundTable rows={report.performances} />
            </section>
          )}

          {/* 建议 */}
          {report.advices && report.advices.length > 0 && (
            <section className="mb-2">
              <AdviceCard advices={report.advices} />
            </section>
          )}
        </>
      )}

      {/* 删除确认弹窗 */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 px-4"
          onClick={() => !deleting && setConfirmDelete(false)}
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
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="h-9 px-4 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-[0.8125rem] font-medium text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] disabled:opacity-60 transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={doDelete}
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
