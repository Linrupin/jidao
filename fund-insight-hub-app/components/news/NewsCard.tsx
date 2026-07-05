'use client';
import { useState } from 'react';

// 兼容 lib/types.NewsItem（mock，id: string）与 lib/api.NewsItem（后端，id: number）
export type NewsCardItem = {
  id: string | number;
  title: string;
  summary?: string | null;
  source?: string | null;
  url?: string | null;
  publishTime?: string | null;
  sentiment?: 'up' | 'down' | 'flat';
  category?: string | null;
  reads?: number;
};

function sentMeta(s?: string) {
  if (s === 'up') return { label: '利好', dot: 'bg-up', text: 'text-up' };
  if (s === 'down') return { label: '利空', dot: 'bg-down', text: 'text-down' };
  return { label: '中性', dot: 'bg-flat', text: 'text-flat' };
}

export default function NewsCard({ news }: { news: NewsCardItem }) {
  const [booked, setBooked] = useState(false);
  const s = sentMeta(news.sentiment);
  return (
    <article className="group bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md p-3.5 transition-all hover:bg-[var(--color-surface-2)] hover:border-[var(--color-border-strong)] hover:-translate-y-px flex flex-col gap-1.5 min-w-0">
      <div className="flex items-center gap-2 min-w-0">
        {news.category && (
          <span className="inline-flex items-center h-5 px-[7px] bg-accent-lighter text-[#6B5320] text-[0.625rem] font-semibold rounded-[4px] tracking-[0.01em] whitespace-nowrap">
            {news.category}
          </span>
        )}
        <span className={`inline-flex items-center gap-1 text-[0.6875rem] font-medium ${s.text} whitespace-nowrap`}>
          <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
          {s.label}
        </span>
        <span className="ml-auto num text-[0.6875rem] text-[var(--color-text-subtle)] whitespace-nowrap">{news.publishTime}</span>
      </div>
      <p className="font-semibold text-[0.9375rem] leading-[1.4] text-[var(--color-text)] group-hover:text-primary transition-colors line-clamp-2 m-0">
        {news.url ? (
          <a
            href={news.url}
            target="_blank"
            rel="noopener noreferrer"
            className="no-underline text-inherit hover:text-primary inline-flex items-start gap-1 align-top"
          >
            <span>{news.title}</span>
            <svg className="shrink-0 mt-[3px] opacity-50 group-hover:opacity-100 transition-opacity" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </a>
        ) : (
          news.title
        )}
      </p>
      {news.summary && (
        <p className="text-xs leading-[1.55] text-[var(--color-text-muted)] line-clamp-1 min-w-0 m-0">{news.summary}</p>
      )}
      <div className="flex items-center gap-3.5 mt-0.5">
        <span className="font-medium text-[0.6875rem] text-[var(--color-text-subtle)] whitespace-nowrap">{news.source}</span>
        {news.reads !== undefined && (
          <span className="num text-[0.6875rem] text-[var(--color-text-subtle)] whitespace-nowrap inline-flex items-center gap-1">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
            {news.reads.toLocaleString('en-US')}
          </span>
        )}
        {news.url && (
          <a
            href={news.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[0.6875rem] font-medium text-accent no-underline whitespace-nowrap inline-flex items-center gap-0.5 hover:opacity-80"
          >
            阅读原文
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 17L17 7" /><path d="M7 7h10v10" />
            </svg>
          </a>
        )}
        <button
          type="button"
          onClick={() => setBooked((v) => !v)}
          aria-label="收藏"
          className={`ml-auto w-[26px] h-[26px] inline-flex items-center justify-center border rounded-[4px] transition-colors ${
            booked ? 'bg-accent-lighter border-accent text-[#6B5320]' : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-subtle)] hover:border-accent hover:text-accent'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill={booked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      </div>
    </article>
  );
}
