'use client';
import dynamic from 'next/dynamic';
import type { CorrelationMatrix } from '@/lib/types';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

export default function CorrelationHeatmap({ corr }: { corr: CorrelationMatrix }) {
  const { labels, matrix } = corr;
  const data: [number, number, number][] = [];
  let min = 1, max = 0;
  for (let i = 0; i < labels.length; i++) {
    for (let j = 0; j < labels.length; j++) {
      const v = matrix[i][j];
      data.push([j, i, +v.toFixed(2)]);
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }

  const option = {
    tooltip: {
      position: 'top',
      formatter: (p: any) => `${labels[p.value[1]]} × ${labels[p.value[0]]}<br/>相关系数 ${p.value[2]}`,
    },
    grid: { left: 80, right: 20, top: 20, bottom: 60 },
    xAxis: {
      type: 'category',
      data: labels,
      splitArea: { show: true },
      axisLabel: { color: '#5A6B7E', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 },
      axisLine: { show: false }, axisTick: { show: false },
    },
    yAxis: {
      type: 'category',
      data: labels,
      splitArea: { show: true },
      axisLabel: { color: '#5A6B7E', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 },
      axisLine: { show: false }, axisTick: { show: false },
    },
    visualMap: {
      min, max,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 5,
      textStyle: { color: '#8A99AC', fontSize: 10 },
      inRange: { color: ['#E6F5F1', '#C8A24B', '#C0392B'] },
    },
    series: [
      {
        type: 'heatmap',
        data,
        label: { show: true, color: '#0F1B2D', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 },
        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.3)' } },
      },
    ],
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">基金相关性矩阵</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">Pearson 相关系数 · 近 1 年周收益</span>
      </div>
      <div className="p-5">
        <div className="w-full h-[360px]">
          <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        </div>
        {corr.caption && <p className="text-xs text-[var(--color-text-muted)] text-center mt-1 mb-0">{corr.caption}</p>}
      </div>
    </div>
  );
}
