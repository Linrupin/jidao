import AppShell from '@/components/shell/AppShell';
import FundsClient from '@/components/funds/FundsClient';

export default function FundsPage() {
  return (
    <AppShell activeNav="funds">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          <h1 className="text-[1.5rem] font-semibold leading-[1.3] tracking-[-0.01em] m-0 text-[var(--color-text)]">
            基金库
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">
            全市场基金筛选 · 多维排序 · 一键加入分析
          </p>
        </div>
        <div className="flex flex-col items-end shrink-0">
          <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)]">数据来源</span>
          <span className="text-sm font-medium text-[var(--color-text)] leading-tight">天天基金 · 实时同步</span>
        </div>
      </header>

      <FundsClient />
    </AppShell>
  );
}
