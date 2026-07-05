'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import HoldingInputTable from '@/components/report/HoldingInputTable';
import RadarScoreCard from '@/components/report/RadarScoreCard';
import BacktestKpi from '@/components/report/BacktestKpi';
import AssetPie from '@/components/report/AssetPie';
import CorrelationHeatmap from '@/components/report/CorrelationHeatmap';
import SingleFundTable from '@/components/report/SingleFundTable';
import AdviceCard from '@/components/report/AdviceCard';
import FundSearchModal from '@/components/report/FundSearchModal';
import { usePortfolioStore } from '@/lib/store';
import { generateReport, getUserPortfolio, saveUserPortfolio, type FundItem } from '@/lib/api';
import { useAuth } from '@/components/auth/AuthProvider';
import type { PortfolioDiagnosis } from '@/lib/types';

// 加载过程中的进度提示文案（按时间推进切换，让长等待不再枯燥）
const PROGRESS_HINTS = [
  '正在读取您持仓的基金信息…',
  '拉取各基金近 1 年真实净值表现…',
  '计算组合加权收益与风险指标…',
  '分析资产配置与基金相关性…',
  '调用 GLM-5.2 进行 AI 智能诊断…',
  '正在生成专属组合分析报告…',
];

export default function ReportClient() {
  const holdings = usePortfolioStore((s) => s.holdings);
  const setHoldings = usePortfolioStore((s) => s.setHoldings);
  const addHolding = usePortfolioStore((s) => s.addHolding);
  const { user, hydrated } = useAuth();
  const [report, setReport] = useState<PortfolioDiagnosis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressIdx, setProgressIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  // 提示条 / toast 文案
  const [toast, setToast] = useState<string | null>(null);
  // 标记：是否已保存到历史记录（用于 toast 中展示查看历史链接）
  const [historySaved, setHistorySaved] = useState(false);
  // 服务端持仓加载中（仅登录用户首次进入）
  const [loadingPortfolio, setLoadingPortfolio] = useState(false);
  // 搜索弹窗是否打开
  const [searchOpen, setSearchOpen] = useState(false);

  // debounce 同步定时器引用（holdings 变化时延迟 1s 上传服务端）
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 标记：是否正在从服务端覆盖本地（避免覆盖期间触发回写）
  const skipSync = useRef(false);

  // 登录用户首次进入：加载云端持仓覆盖本地
  useEffect(() => {
    if (!hydrated) return;
    if (!user) return;
    let cancelled = false;
    (async () => {
      setLoadingPortfolio(true);
      try {
        const remote = await getUserPortfolio();
        if (cancelled) return;
        if (remote && remote.length > 0) {
          skipSync.current = true;
          setHoldings(
            remote.map((r) => ({ code: r.code, name: r.name, amount: r.amount }))
          );
          // 等 store 应用完再解除 skip
          setTimeout(() => {
            skipSync.current = false;
          }, 0);
        }
      } catch {
        // 加载失败保持现状，不阻塞用户
      } finally {
        if (!cancelled) setLoadingPortfolio(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user, setHoldings]);

  // holdings 变化时 debounce 1s 同步到服务端（仅登录用户、非覆盖期间）
  useEffect(() => {
    if (!user) return;
    if (skipSync.current) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      try {
        await saveUserPortfolio(
          holdings.map((h) => ({
            code: h.code,
            name: h.name || '',
            amount: h.amount,
          }))
        );
      } catch {
        // 同步失败静默处理（不打扰用户）
      }
    }, 1000);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [holdings, user]);

  // toast 3 秒自动消失（保留历史记录入口可点击）
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => {
      setToast(null);
      setHistorySaved(false);
    }, 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const regenerate = async () => {
    if (holdings.length === 0) {
      setError('请先添加基金到持仓');
      return;
    }

    setLoading(true);
    setError(null);
    setReport(null);
    setProgressIdx(0);
    setElapsedSec(0);

    // 进度提示切换：每 ~10 秒推进一条文案
    const hintTimer = setInterval(() => {
      setProgressIdx((i) => Math.min(i + 1, PROGRESS_HINTS.length - 1));
    }, 10000);
    // 计时器：显示已等待秒数
    const secTimer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    try {
      const data = await generateReport(
        holdings.map((h) => ({ code: h.code, amount: h.amount, name: h.name }))
      );
      // 拆分出 history_id（登录用户才会有）
      const { history_id, ...reportData } = data as PortfolioDiagnosis & {
        history_id?: number | null;
      };
      setReport(reportData);
      if (history_id) {
        setHistorySaved(true);
        setToast('报告已保存到历史记录');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // 常见超时/网络错误给出更友好的提示
      if (/Failed to fetch|NetworkError|timeout|504|502/i.test(msg)) {
        setError('AI 服务响应超时，请稍后重试（GLM-5.2 调用通常需要 40-70 秒）');
      } else {
        setError(msg || '报告生成失败，请稍后重试');
      }
    } finally {
      clearInterval(hintTimer);
      clearInterval(secTimer);
      setLoading(false);
    }
  };

  return (
    <>
      {/* 未登录提示条：告知登录后可享受云端同步 + 历史报告 */}
      {hydrated && !user && (
        <div className="mb-4 flex items-center gap-3 p-3.5 rounded-md border border-[var(--color-accent-tint-2)] bg-[var(--color-accent-tint-2)]/15 text-sm text-[var(--color-text)]">
          <svg className="shrink-0 text-[var(--color-accent)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
          </svg>
          <span className="flex-1">登录后可保存持仓并查看历史分析报告</span>
          <Link
            href="/login"
            className="shrink-0 inline-flex items-center h-8 px-3 rounded-md bg-primary text-white text-xs font-medium hover:bg-[var(--color-primary-tint-2)] transition-colors"
          >
            去登录
          </Link>
        </div>
      )}

      {/* 服务端持仓加载提示 */}
      {loadingPortfolio && (
        <div className="mb-4 flex items-center gap-2 p-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] text-xs text-[var(--color-text-muted)]">
          <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
          </svg>
          正在从云端同步您的持仓…
        </div>
      )}

      {/* 已登录用户：显示历史报告入口按钮 */}
      {hydrated && user && (
        <div className="mb-4 flex justify-end">
          <Link
            href="/history"
            className="inline-flex items-center gap-1.5 h-9 px-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md text-sm font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" />
            </svg>
            历史报告
          </Link>
        </div>
      )}

      {/* toast 提示 */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-md bg-[var(--color-up)] text-white shadow-[var(--shadow-lg)] text-sm font-medium animate-[fadeIn_0.2s_ease-out]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span>{toast}</span>
          {historySaved && (
            <Link
              href="/history"
              className="ml-2 inline-flex items-center h-7 px-2.5 rounded bg-white/15 hover:bg-white/25 transition-colors text-xs font-semibold text-white"
            >
              查看
            </Link>
          )}
        </div>
      )}

      <section className="mb-6">
        <HoldingInputTable />
        <div className="flex items-center justify-end gap-3 mt-4">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-4 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md text-sm font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
            添加基金
          </button>
          <button
            type="button"
            onClick={regenerate}
            disabled={loading}
            data-dom-id="cta-regenerate"
            className="inline-flex items-center gap-1.5 h-10 px-5 bg-primary text-white rounded-md text-sm font-semibold hover:bg-primary-800 disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
            )}
            {loading ? '生成中…' : '生成分析报告'}
          </button>
        </div>

        {/* 空持仓提示 */}
        {error && !loading && (
          <div className="mt-4 flex items-start gap-3 p-4 rounded-md border border-[var(--color-down)]/30 bg-[var(--color-down)]/5 text-sm text-[var(--color-text)]">
            <svg className="mt-0.5 shrink-0 text-[var(--color-down)]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
            </svg>
            <div className="flex-1">
              <p className="m-0">{error}</p>
            </div>
            <button
              type="button"
              onClick={regenerate}
              className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-muted)] hover:border-primary hover:text-primary transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
              重试
            </button>
          </div>
        )}
      </section>

      {/* 加载中：专业的长任务等待态 */}
      {loading && (
        <section className="mb-6">
          <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
            <svg className="animate-spin text-primary mb-5" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
            </svg>
            <h3 className="text-base font-semibold text-[var(--color-text)] m-0 mb-2">
              AI 正在分析您的持仓组合…
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] m-0 mb-1">
              {PROGRESS_HINTS[progressIdx]}
            </p>
            <p className="text-xs text-[var(--color-text-subtle)] m-0">
              已等待 {elapsedSec} 秒 · 通常需要 40-70 秒
            </p>
          </div>
        </section>
      )}

      {/* 初始空状态 */}
      {!loading && !report && !error && (
        <section className="mb-6">
          <div className="flex flex-col items-center justify-center text-center py-16 px-6 bg-[var(--color-surface)] border border-dashed border-[var(--color-border)] rounded-md">
            <svg className="text-[var(--color-text-subtle)] mb-4" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M9 13h6" /><path d="M9 17h6" />
            </svg>
            <p className="text-sm text-[var(--color-text-muted)] m-0">
              点击「生成分析报告」开始 AI 智能诊断
            </p>
          </div>
        </section>
      )}

      {/* 报告内容 */}
      {!loading && report && (
        <>
          {/* 组合总评 */}
          {report.summary && (
            <section className="mb-6">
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
          <section className="mb-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
            <RadarScoreCard radar={report.radar} />
            <BacktestKpi kpi={report.backtest} />
            {report.asset && <AssetPie asset={report.asset} />}
          </section>

          {/* 相关性 */}
          {report.correlation && (
            <section className="mb-6">
              <CorrelationHeatmap corr={report.correlation} />
            </section>
          )}

          {/* 单基金业绩 */}
          {report.performances && report.performances.length > 0 && (
            <section className="mb-6">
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

      {/* 基金搜索弹窗 */}
      <FundSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        existingCodes={holdings.map((h) => h.code)}
        onAdd={(f: FundItem) => {
          addHolding({ code: f.code, name: f.name, amount: 10000 });
          setToast(`已添加 ${f.code} ${f.name}`);
          // 添加后不关闭弹窗，让用户继续添加多只
        }}
      />
    </>
  );
}
