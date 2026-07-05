import AppShell from '@/components/shell/AppShell';
import HistoryList from '@/components/history/HistoryList';
import RequireAuth from '@/components/auth/RequireAuth';

// 历史报告列表页（需要登录）
export default function HistoryPage() {
  return (
    <RequireAuth>
      <AppShell activeNav="history">
        <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div className="min-w-0">
            <h1 className="text-[1.5rem] font-semibold leading-[1.3] tracking-[-0.01em] m-0 text-[var(--color-text)]">
              历史报告
            </h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">
              回看每次组合诊断的完整报告与当时持仓
            </p>
          </div>
        </header>

        <HistoryList />
      </AppShell>
    </RequireAuth>
  );
}
