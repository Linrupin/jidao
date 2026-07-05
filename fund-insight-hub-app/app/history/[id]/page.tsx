import AppShell from '@/components/shell/AppShell';
import HistoryDetail from '@/components/history/HistoryDetail';

// 历史报告详情页（动态路由）
// params.id 来自 URL：/history/[id]
export default function HistoryDetailPage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  return (
    <AppShell activeNav="history">
      {/* id 非法时给出兜底提示，避免请求 /my/report/NaN */}
      {Number.isNaN(id) ? (
        <div className="flex flex-col items-center justify-center text-center py-20 px-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md">
          <p className="text-sm text-[var(--color-text)] m-0 mb-4">无效的报告 ID</p>
          <a
            href="/history"
            className="inline-flex items-center h-9 px-4 bg-primary text-white rounded-md text-sm font-medium hover:bg-[var(--color-primary-tint-2)] transition-colors"
          >
            返回列表
          </a>
        </div>
      ) : (
        <HistoryDetail id={id} />
      )}
    </AppShell>
  );
}
