'use client';
import { useState, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { mockSparkline } from '@/lib/mock';
import { searchFunds, type FundItem } from '@/lib/api';

// 客户端动态加载 ECharts，避免 SSR 报错
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface Props {
  /** 搜索成功时回调，把搜到的基金传回父组件展示 */
  onFound?: (fund: FundItem) => void;
}

/**
 * 首页 Hero 区：基金代码搜索框
 * - 点击「搜索」后在首页直接展示该基金信息（不跳转）
 */
export default function FundInputHero({ onFound }: Props) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spark = mockSparkline();

  const handleSearch = async () => {
    const kw = code.trim();
    if (!kw) {
      setError('请输入基金代码或名称');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await searchFunds({
        keyword: kw,
        page: 1,
        size: 1,
        sort: 'oneYearReturn',
        order: 'desc',
      });
      if (!res.items || res.items.length === 0) {
        setError(`未找到与「${kw}」相关的基金，请检查代码或名称`);
        return;
      }
      onFound?.(res.items[0]);
    } catch (e) {
      setError(e instanceof Error ? e.message : '搜索失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const option = {
    grid: { left: 0, right: 0, top: 8, bottom: 0 },
    xAxis: { type: 'category', show: false, boundaryGap: false, data: spark.dates },
    yAxis: { type: 'value', show: false, scale: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(11,37,69,0.92)',
      borderColor: 'rgba(200,162,75,0.4)',
      borderWidth: 1,
      textStyle: { color: '#FFFFFF', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 },
      formatter: (p: any) => `${p[0].name}<br/>净值 ${Number(p[0].value).toFixed(4)}`,
    },
    series: [
      {
        type: 'line',
        smooth: true,
        symbol: 'none',
        data: spark.data,
        lineStyle: { color: '#16A085', width: 2 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(22,160,133,0.45)' },
              { offset: 1, color: 'rgba(22,160,133,0.02)' },
            ],
          },
        },
      },
    ],
  };

  return (
    <section
      aria-label="基金代码查询"
      className="relative grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center px-8 py-8 mb-7 rounded-lg shadow-lg overflow-hidden"
      style={{ background: 'linear-gradient(135deg,#0B2545 0%,#133561 100%)' }}
    >
      {/* decorative grid texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative min-w-0">
        <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-accent">
          投研终端 · INSTANT SEARCH
        </span>
        <h2 className="font-bold text-[1.75rem] leading-[1.25] tracking-[-0.01em] text-white my-2.5">
          输入基金代码，即时查看基金详情
        </h2>
        <p className="text-sm text-[#CFDAE8] mt-0 mb-[22px] max-w-[480px]">
          支持按代码或名称搜索，一键加入组合诊断、相关性分析、历史回测
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="flex flex-wrap items-stretch gap-2.5"
        >
          <label className="relative flex-[1_1_260px] min-w-0">
            <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[#CFDAE8] block mb-[5px]">
              基金代码 / 名称
            </span>
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A8C0D9]"
                width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="输入基金代码或名称，如 001606 / 农银"
                aria-label="基金代码或名称"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full h-[42px] pl-10 pr-3 bg-white/[0.06] border border-white/20 rounded-md text-white num text-[0.9rem] outline-none focus:border-accent focus:bg-white/10 transition-colors placeholder:text-white/40"
              />
            </div>
          </label>
          <button
            type="submit"
            disabled={loading}
            data-dom-id="cta-search-fund"
            className="flex-[0_0_auto] self-end h-[42px] px-[22px] bg-accent text-primary border-none rounded-md font-semibold text-[0.9rem] cursor-pointer inline-flex items-center gap-2 hover:bg-accent-light active:translate-y-px transition-colors disabled:opacity-60"
          >
            {loading ? (
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
            )}
            {loading ? '搜索中…' : '搜 索'}
          </button>
        </form>

        {/* 错误提示 */}
        {error && (
          <div className="mt-3 flex items-center gap-2 text-[0.8125rem] text-[#FFB3B3]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-[18px] mt-[18px] flex-wrap">
          {[
            { v: '24,550+', l: '覆盖基金' },
            { v: '< 1s', l: '搜索响应' },
            { v: '10yr', l: '历史回测' },
          ].map((s, i) => (
            <div key={s.l} className="flex items-center gap-[18px]">
              {i > 0 && <div className="w-px bg-white/15" />}
              <div className="flex flex-col gap-0.5">
                <span className="num text-white text-[1.05rem]">{s.v}</span>
                <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[#CFDAE8]">
                  {s.l}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* sparkline */}
      <div className="relative min-w-0">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <div className="flex items-baseline gap-2">
            <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[#CFDAE8]">
              示例 · 农银汇理研究精选
            </span>
            <span className="num text-[#A8C0D9] text-xs">001606</span>
          </div>
          <span className="num text-up text-[0.85rem] bg-[rgba(22,160,133,0.18)] px-1.5 py-0.5 rounded-[4px]">
            +18.42%
          </span>
        </div>
        <div className="w-full h-[180px]">
          <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-xs text-[#A8C0D9]">近1年净值走势</span>
          <span className="num text-[#CFDAE8] text-[0.7rem]">净值 1.8420</span>
        </div>
      </div>
    </section>
  );
}
