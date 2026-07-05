import AppShell from '@/components/shell/AppShell';
import NewsClient from '@/components/news/NewsClient';

export default function NewsPage() {
  return (
    <AppShell activeNav="news">
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          <h1 className="text-[1.5rem] font-semibold leading-[1.3] tracking-[-0.01em] m-0 text-[var(--color-text)]">
            财经资讯
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">
            行业动态 · 基金经理观点 · 热点话题一站式追踪
          </p>
        </div>
      </header>

      <NewsClient />
    </AppShell>
  );
}
