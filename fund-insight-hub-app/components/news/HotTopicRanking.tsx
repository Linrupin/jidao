import type { NewsCategory } from '@/lib/api';

// 热门分类排行：根据后端返回的分类资讯数量排序展示
export default function HotTopicRanking({ categories }: { categories: NewsCategory[] }) {
  // 按资讯数量降序，取前 10
  const top = [...categories].sort((a, b) => b.count - a.count).slice(0, 10);

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md pt-3.5 pb-2 sticky top-4">
      <div className="flex items-center gap-2 px-3.5 pb-3 border-b border-[var(--color-border)] mb-1.5">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
        </svg>
        <span className="text-sm font-semibold text-[var(--color-text)]">热门分类 TOP{top.length}</span>
        <span className="ml-auto num text-[0.625rem] text-[var(--color-text-subtle)] tracking-[0.02em]">实时更新</span>
      </div>
      <div className="flex flex-col">
        {top.map((t, i) => {
          const rank = i + 1;
          const isTop = rank <= 3;
          return (
            <div
              key={t.name}
              className={`flex items-center gap-2.5 px-3.5 py-[7px] cursor-pointer min-w-0 transition-colors hover:bg-[var(--color-surface-2)] ${
                isTop ? 'bg-accent-lighter/40 hover:bg-accent-lighter/70' : ''
              }`}
            >
              <span className={`w-5 shrink-0 text-center num font-semibold ${isTop ? 'text-accent text-base' : 'text-[var(--color-text-subtle)] text-sm'}`}>
                {rank}
              </span>
              <span className="flex-1 min-w-0 text-xs font-medium text-[var(--color-text)] truncate">{t.name}</span>
              <span className="num text-[0.625rem] text-[var(--color-text-subtle)] whitespace-nowrap min-w-[38px] text-right">{t.count}</span>
            </div>
          );
        })}
        {top.length === 0 && (
          <div className="px-3.5 py-6 text-center text-xs text-[var(--color-text-subtle)]">暂无分类数据</div>
        )}
      </div>
    </div>
  );
}
