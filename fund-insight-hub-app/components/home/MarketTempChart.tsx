'use client';
import dynamic from 'next/dynamic';
import { mockMarketTemp } from '@/lib/mock';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

export default function MarketTempChart() {
  const { dates, returns } = mockMarketTemp();
  const colors = returns.map((r) => (r >= 0 ? '#16A085' : '#C0392B'));
  const range = returns.reduce((s, r) => s + r, 0);
  const avg = range / returns.length;

  const option = {
    grid: { left: 36, right: 8, top: 6, bottom: 22 },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: '#E1E7EE' } },
      axisTick: { show: false },
      axisLabel: { color: '#8A99AC', fontFamily: 'JetBrains Mono, monospace', fontSize: 10, interval: 4 },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#E1E7EE', type: 'dashed' } },
      axisLabel: {
        color: '#8A99AC',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 10,
        formatter: (v: number) => `${v}%`,
      },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0B2545',
      borderColor: 'transparent',
      textStyle: { color: '#FFFFFF', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 },
      formatter: (p: any) => `${p[0].name}<br/>${p[0].value >= 0 ? '+' : ''}${p[0].value}%`,
    },
    series: [
      {
        type: 'bar',
        data: returns,
        itemStyle: { color: (p: any) => colors[p.dataIndex] },
        barWidth: '60%',
      },
    ],
  };

  return (
    <section
      aria-label="近30日市场温度"
      className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm px-5 pt-4 pb-3"
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">近30日市场温度</h3>
          <span className="text-xs text-[var(--color-text-subtle)]">· 沪深300日收益率</span>
        </div>
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)]">区间</span>
            <span className={`num text-[0.85rem] font-semibold ${range >= 0 ? 'text-up' : 'text-down'}`}>
              {range >= 0 ? '+' : ''}{range.toFixed(2)}%
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)]">日均</span>
            <span className="num text-[var(--color-text)] text-[0.85rem]">{avg >= 0 ? '+' : ''}{avg.toFixed(2)}%</span>
          </div>
        </div>
      </div>
      <div className="w-full h-[140px]">
        <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
      </div>
    </section>
  );
}
