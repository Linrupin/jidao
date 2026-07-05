import Link from 'next/link';

const CAPS = [
  {
    href: '/report',
    title: '组合诊断',
    desc: '资产配置 / 相关性 / 回测三维评分',
    cta: '开始诊断',
    icon: (
      <>
        <path d="M12 2L4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4z" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
  },
  {
    href: '/news',
    title: '资讯聚合',
    desc: '行业 / 基金经理 / 热点话题一站式追踪',
    cta: '查看资讯',
    icon: (
      <>
        <path d="M4 5h12a2 2 0 0 1 2 2v11a2 2 0 0 0 2-2V9" />
        <path d="M16 5v13" />
        <path d="M4 5v13a2 2 0 0 0 2 2h10" />
        <path d="M7 9h5" />
        <path d="M7 13h5" />
      </>
    ),
  },
  {
    href: '/funds',
    title: '基金筛选',
    desc: '多维筛选 + 风险收益排序，定位目标基金',
    cta: '进入筛选',
    icon: <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />,
  },
];

export default function CapabilityCards() {
  return (
    <section aria-label="核心能力" className="mb-7">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CAPS.map((c) => (
          <article
            key={c.href}
            className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-md shadow-sm p-[22px] flex flex-col gap-3 transition-transform hover:-translate-y-0.5 hover:border-[var(--color-border-strong)]"
          >
            <span className="w-10 h-10 grid place-items-center bg-[#F4F7FA] rounded-md text-primary">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {c.icon}
              </svg>
            </span>
            <div className="min-w-0">
              <h3 className="text-[1.0625rem] font-semibold leading-[1.4] text-[var(--color-text)] m-0">{c.title}</h3>
              <p className="text-sm text-[var(--color-text-muted)] mt-1.5 mb-0">{c.desc}</p>
            </div>
            <Link
              href={c.href}
              className="mt-auto inline-flex items-center gap-1.5 text-accent no-underline font-medium text-[0.8125rem] self-start hover:opacity-80"
            >
              {c.cta}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" /><path d="M13 6l6 6-6 6" />
              </svg>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
