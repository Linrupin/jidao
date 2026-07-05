import type { AdviceItem } from '@/lib/types';

const TYPE_STYLE: Record<AdviceItem['type'], { label: string; cls: string; icon: JSX.Element }> = {
  good: {
    label: '优势',
    cls: 'border-l-up bg-up-bg/40',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16A085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4L12 14.01l-3-3" />
      </svg>
    ),
  },
  warn: {
    label: '注意',
    cls: 'border-l-accent bg-accent-lighter/20',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C8A24B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <path d="M12 9v4" /><path d="M12 17h.01" />
      </svg>
    ),
  },
  bad: {
    label: '风险',
    cls: 'border-l-down bg-down-bg/40',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C0392B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
      </svg>
    ),
  },
};

export default function AdviceCard({ advices }: { advices: AdviceItem[] }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">优化建议</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">基于诊断结果推导</span>
      </div>
      <div className="p-5 flex flex-col gap-3">
        {advices.map((a, i) => {
          const s = TYPE_STYLE[a.type] ?? TYPE_STYLE.warn;
          return (
            <div key={i} className={`flex items-start gap-3 p-3.5 rounded-md border-l-[3px] ${s.cls}`}>
              <span className="shrink-0 mt-0.5">{s.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-[var(--color-text)]">{a.title}</span>
                  <span className="text-[0.6875rem] text-[var(--color-text-subtle)] uppercase tracking-wider">{s.label}</span>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] leading-relaxed m-0">{a.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
