'use client';
import dynamic from 'next/dynamic';
import type { RadarScore } from '@/lib/types';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

export default function RadarScoreCard({ radar }: { radar: RadarScore }) {
  const option = {
    radar: {
      indicator: radar.dimensions.map((name) => ({ name, max: 5 })),
      shape: 'polygon',
      splitNumber: 5,
      axisName: { color: '#5A6B7E', fontSize: 12 },
      splitLine: { lineStyle: { color: '#E1E7EE' } },
      splitArea: { areaStyle: { color: ['rgba(244,247,250,0.6)', 'rgba(255,255,255,0)'] } },
      axisLine: { lineStyle: { color: '#E1E7EE' } },
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: radar.values,
            name: '组合',
            areaStyle: { color: 'rgba(11,37,69,0.18)' },
            lineStyle: { color: '#0B2545', width: 2 },
            itemStyle: { color: '#C8A24B' },
            symbolSize: 5,
          },
        ],
      },
    ],
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">组合诊断</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">5 分制</span>
      </div>
      <div className="p-5">
        <div className="w-full h-[260px]">
          <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        </div>
        {radar.caption && <p className="text-xs text-[var(--color-text-muted)] text-center mt-1 mb-0">{radar.caption}</p>}
      </div>
    </div>
  );
}
