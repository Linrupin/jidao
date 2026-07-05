'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/shell/AppShell';
import FundInputHero from '@/components/home/FundInputHero';
import FundInfoCard from '@/components/home/FundInfoCard';
import CapabilityCards from '@/components/home/CapabilityCards';
import HotFundTable from '@/components/home/HotFundTable';
import NewsPreview from '@/components/home/NewsPreview';
import MarketTempChart from '@/components/home/MarketTempChart';
import { getPopularFunds, searchNews, type FundItem, type NewsItem as ApiNewsItem } from '@/lib/api';
import type { FundSummary, NewsItem } from '@/lib/types';

// API 基金条目 → 前端 FundSummary
function toFundSummary(it: FundItem): FundSummary {
  return {
    code: it.code,
    name: it.name,
    // 前端类型要求 number，对 null 做兜底
    nav: it.nav ?? 0,
    navDate: it.navDate ?? undefined,
    oneYearReturn: it.oneYearReturn ?? undefined,
    risk5Level: it.risk5Level ?? undefined,
    type: it.type,
    typeName: it.typeName,
    sharpe: it.sharpe ?? undefined,
    maxDrawdown: it.maxDrawdown ?? undefined,
  };
}

// API 资讯条目 → 前端 NewsItem（字段名已对齐，id 转 string 以匹配前端类型）
function toNewsItem(it: ApiNewsItem): NewsItem {
  return {
    id: String(it.id),
    title: it.title,
    summary: it.summary ?? undefined,
    source: it.source ?? '',
    url: it.url ?? undefined,
    publishTime: it.publishTime ?? '',
    category: it.category ?? undefined,
  };
}

export default function HomePage() {
  const [funds, setFunds] = useState<FundSummary[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  // 首页搜索到的基金（点击 Hero 搜索后展示）
  const [searchedFund, setSearchedFund] = useState<FundItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // 并发拉取热门基金与资讯预览
        const [fundsResp, newsResp] = await Promise.all([
          getPopularFunds(8),
          searchNews({ size: 6 }),
        ]);
        if (cancelled) return;
        setFunds((fundsResp.items || []).map(toFundSummary));
        setNews((newsResp.items || []).map(toNewsItem));
      } catch (err) {
        console.error('[HomePage] 拉取首页数据失败:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 数据更新时间（真实场景由接口返回的 navDate 决定，这里用当前时间）
  const now = new Date();
  const updateTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 16:00`;

  return (
    <AppShell activeNav="home">
      {/* Page head */}
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div className="min-w-0">
          <h1 className="text-[1.5rem] font-semibold leading-[1.3] tracking-[-0.01em] m-0 text-[var(--color-text)]">
            投资洞察中心
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">
            搜索基金，一键加入组合诊断、相关性分析与历史回测报告
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 px-3 py-1.5 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-subtle)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4" /><path d="M8 2v4" /><path d="M3 10h18" />
          </svg>
          <span className="text-xs text-[var(--color-text-muted)]">数据更新：</span>
          <span className="num text-xs text-[var(--color-text)]">{updateTime}</span>
        </div>
      </header>

      <FundInputHero onFound={setSearchedFund} />

      {/* 搜索结果：基金详情卡片（搜到才显示） */}
      {searchedFund && <FundInfoCard fund={searchedFund} />}

      <CapabilityCards />

      <section aria-label="热门基金与资讯" className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 mb-7">
        {loading ? (
          <>
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm flex items-center justify-center text-sm text-[var(--color-text-muted)] min-h-[280px]">
              热门基金加载中…
            </div>
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm flex items-center justify-center text-sm text-[var(--color-text-muted)] min-h-[280px]">
              资讯加载中…
            </div>
          </>
        ) : (
          <>
            <HotFundTable funds={funds} />
            <NewsPreview news={news} />
          </>
        )}
      </section>

      <MarketTempChart />
    </AppShell>
  );
}
