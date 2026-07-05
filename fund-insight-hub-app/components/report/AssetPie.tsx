'use client';
import dynamic from 'next/dynamic';
import type { AssetDistribution } from '@/lib/types';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

export default function AssetPie({ asset }: { asset: AssetDistribution }) {
  const option = {
    tooltip: { trigger: 'item', formatter: '{b}: {d}%' },
    legend: { show: false },
    series: [
      {
        type: 'pie',
        radius: ['55%', '78%'],
        avoidLabelOverlap: false,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: asset.items.map((it) => ({
          name: it.name,
          value: +(it.value * 100).toFixed(2),
          itemStyle: { color: it.color ?? '#0B2545' },
        })),
      },
    ],
    graphic: [
      {
        type: 'text',
        left: 'center',
        top: '42%',
        style: {
          text: '合计',
          fontSize: 11,
          fill: '#8A99AC',
          textAlign: 'center',
        },
      },
      {
        type: 'text',
        left: 'center',
        top: '52%',
        style: {
          text: asset.total.toLocaleString('en-US'),
          fontSize: 16,
          fontWeight: 600,
          fill: '#0F1B2D',
          fontFamily: 'JetBrains Mono, monospace',
          textAlign: 'center',
        },
      },
    ],
  };

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-[1.0625rem] font-semibold m-0 text-[var(--color-text)]">资产大类分布</h2>
        <span className="text-xs text-[var(--color-text-subtle)]">合计 {asset.total.toLocaleString('en-US')}</span>
      </div>
      <div className="p-5">
        <div className="w-full h-[200px]">
          <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        </div>
        <div className="flex gap-4 justify-center mt-1">
          {asset.items.map((it) => (
            <span key={it.name} className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <span className="inline-block w-2.5 h-2.5 rounded-[2px]" style={{ background: it.color ?? '#0B2545' }} />
              {it.name} {(it.value * 100).toFixed(2)}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
