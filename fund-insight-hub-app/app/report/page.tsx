import AppShell from '@/components/shell/AppShell';
import ReportClient from '@/components/report/ReportClient';
import RequireAuth from '@/components/auth/RequireAuth';

export default function ReportPage() {
  const now = new Date();
  const updateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 16:00`;

  return (
    <RequireAuth>
      <AppShell activeNav="report">
        {/* Page head */}
        <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h1 className="text-[1.5rem] font-semibold leading-[1.3] tracking-[-0.01em] m-0 text-[var(--color-text)]">
              组合分析报告
            </h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">
              上传持仓，生成专业诊断、回测与优化建议
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] shrink-0">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
            </svg>
            <span>更新于 <span className="num text-[var(--color-text)]">{updateTime}</span></span>
          </div>
        </header>

        <ReportClient />
      </AppShell>
    </RequireAuth>
  );
}
