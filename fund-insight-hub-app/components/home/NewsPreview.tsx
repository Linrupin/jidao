import Link from 'next/link';
import type { NewsItem } from '@/lib/types';

function dotColor(s?: string) {
  if (s === 'up') return 'bg-up';
  if (s === 'down') return 'bg-down';
  return 'bg-flat';
}

export default function NewsPreview({ news }: { news: NewsItem[] }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm overflow-hidden min-w-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">资讯速览</h3>
          <span className="text-xs text-[var(--color-text-subtle)]">· 财经资讯</span>
        </div>
        <Link href="/news" className="text-accent no-underline font-medium text-[0.8125rem] shrink-0 whitespace-nowrap hover:opacity-80">
          查看全部 →
        </Link>
      </div>
      <ul className="list-none m-0 p-0">
        {news.map((n) => {
          const Tag = (n.url ? 'a' : 'div') as 'a' | 'div';
          const linkProps = n.url
            ? { href: n.url, target: '_blank', rel: 'noopener noreferrer' }
            : {};
          return (
          <li key={n.id} className="px-5 py-3.5 border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-2)] transition-colors">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className={`shrink-0 mt-1.5 w-[7px] h-[7px] rounded-full ${dotColor(n.sentiment)}`} />
              <div className="min-w-0 flex-1">
                <Tag {...linkProps} className="block no-underline text-inherit hover:text-primary transition-colors">
                  <span className="text-sm text-[var(--color-text)] font-medium inline break-words">
                    {n.title}
                    {n.url && (
                      <svg className="inline-block ml-1 -mt-0.5 opacity-40" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    )}
                  </span>
                </Tag>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-[var(--color-text-muted)]">{n.source}</span>
                  <span className="text-xs text-[var(--color-text-subtle)]">·</span>
                  <span className="num text-[0.7rem] text-[var(--color-text-subtle)]">{n.publishTime}</span>
                </div>
              </div>
            </div>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
