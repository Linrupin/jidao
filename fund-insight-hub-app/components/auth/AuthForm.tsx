'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { login, register } from '@/lib/api';

interface Props {
  mode: 'login' | 'register';
}

type Risk = 'low' | 'mlow' | 'mid' | 'mhigh' | 'high';

const riskChoices: { value: Risk; title: string; desc: string; tone: string }[] = [
  { value: 'low', title: '稳健保值', desc: '更关注回撤与流动性', tone: 'border-up bg-up-bg/35 text-up' },
  { value: 'mid', title: '平衡增长', desc: '在波动与收益间平衡', tone: 'border-primary bg-primary-100 text-primary' },
  { value: 'high', title: '进取成长', desc: '接受波动，追求长期增值', tone: 'border-down bg-down-bg/35 text-down' },
];

const horizons = ['1 年以内', '1–3 年', '3–5 年', '5 年以上'];
const goals = ['资产稳健增值', '长期养老储备', '子女教育储备', '行业主题投资'];

function Icon({ children }: { children: React.ReactNode }) {
  return <span className="w-9 h-9 shrink-0 grid place-items-center rounded-[10px] bg-accent/15 text-accent">{children}</span>;
}

/** 登录与注册：注册页额外收集基础偏好，并将其用于进入基金库后的预筛选。 */
export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuth();
  const isLogin = mode === 'login';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [risk, setRisk] = useState<Risk>('mid');
  const [horizon, setHorizon] = useState('3–5 年');
  const [goal, setGoal] = useState('资产稳健增值');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeRedirect = () => {
    const raw = searchParams.get('redirect') || '';
    return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/report';
  };

  const profileRedirect = (userId: number) => {
    // 有明确回跳地址时优先尊重用户原本的操作；否则让已有画像的用户直接回到推荐结果。
    if (searchParams.get('redirect')) return safeRedirect();
    try {
      const raw = localStorage.getItem(`fi-profile-${userId}`);
      if (!raw) return '/report';
      const profile = JSON.parse(raw) as { risk?: string; goal?: string; horizon?: string };
      const allowed = new Set(['low', 'mlow', 'mid', 'mhigh', 'high']);
      const selectedRisk = profile.risk && allowed.has(profile.risk) ? profile.risk : 'mid';
      return `/funds?recommend=1&risk=${selectedRisk}&goal=${encodeURIComponent(profile.goal || '资产稳健增值')}&horizon=${encodeURIComponent(profile.horizon || '3–5 年')}`;
    } catch {
      return '/report';
    }
  };

  const validate = () => {
    if (username.trim().length < 3 || username.trim().length > 32) return '用户名需为 3–32 个字符';
    if (password.length < 6) return '密码至少需要 6 位';
    if (!isLogin && password !== confirmPwd) return '两次输入的密码不一致';
    return null;
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const invalid = validate();
    if (invalid) return setError(invalid);
    setLoading(true);
    try {
      const response = isLogin
        ? await login(username.trim(), password)
        : await register(username.trim(), password);
      setAuth(response.token, response.user);

      if (!isLogin) {
        // 当前用户偏好用于推荐入口预筛选；后续可迁移为服务端用户画像。
        localStorage.setItem(`fi-profile-${response.user.id}`, JSON.stringify({ risk, horizon, goal, updatedAt: new Date().toISOString() }));
        router.push(`/funds?recommend=1&risk=${risk}&goal=${encodeURIComponent(goal)}&horizon=${encodeURIComponent(horizon)}`);
      } else {
        router.push(profileRedirect(response.user.id));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '操作失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#081d36] p-4 sm:p-8 flex items-center justify-center overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 12% 8%, rgba(200,162,75,.24), transparent 30%), radial-gradient(circle at 92% 88%, rgba(22,160,133,.2), transparent 32%)' }} />
      <div className="relative grid w-full max-w-[1050px] overflow-hidden rounded-[20px] bg-[var(--color-surface)] shadow-2xl grid-cols-1 lg:grid-cols-[1fr_1.1fr]">
        <aside className="bg-gradient-to-br from-primary via-[#123965] to-[#0b2545] px-7 py-8 sm:px-10 sm:py-11 text-white relative overflow-hidden">
          <div className="absolute -right-20 -bottom-24 w-72 h-72 rounded-full border border-accent/20" />
          <div className="absolute -right-6 -bottom-9 w-44 h-44 rounded-full border border-accent/20" />
          <Link href="/" className="relative inline-flex items-center gap-2.5 text-white no-underline">
            <span className="w-9 h-9 grid place-items-center rounded-[8px] bg-accent text-primary">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l5-5 4 3 6-7" /><path d="M3 21h18" /></svg>
            </span>
            <span className="font-semibold tracking-tight">Fund Insight</span>
          </Link>
          <div className="relative mt-12 max-w-[350px]">
            <span className="inline-flex px-2.5 py-1 rounded-full bg-white/10 text-accent text-[0.6875rem] font-semibold tracking-[.08em]">INTELLIGENT FUND DISCOVERY</span>
            <h1 className="mt-4 mb-3 text-[2rem] sm:text-[2.35rem] leading-[1.18] tracking-[-.035em] font-semibold">
              {isLogin ? '回到你的投资决策工作台' : '从了解自己开始，寻找更适合的基金'}
            </h1>
            <p className="text-sm leading-6 text-[#c5d8eb] m-0">
              {isLogin ? '跟踪组合、复盘报告，并继续探索与自己目标匹配的基金。' : '用风险偏好、投资期限和目标筛选基金；所有结果仅供参考，帮助你做出更清晰的决策。'}
            </p>
          </div>
          <div className="relative mt-9 space-y-4">
            <div className="flex gap-3"><Icon><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 17l5-5 4 3 6-7" /><path d="M3 21h18" /></svg></Icon><div><b className="text-sm">多维基金筛选</b><p className="m-0 mt-0.5 text-xs text-[#b3cae1]">风险、收益、类型与历史指标透明呈现</p></div></div>
            <div className="flex gap-3"><Icon><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></Icon><div><b className="text-sm">组合长期复盘</b><p className="m-0 mt-0.5 text-xs text-[#b3cae1]">保存持仓与分析记录，持续观察变化</p></div></div>
            <div className="flex gap-3"><Icon><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9" /><path d="M16 4v16" /><path d="M8 8v12" /><path d="M3 12v8" /></svg></Icon><div><b className="text-sm">适配性提示</b><p className="m-0 mt-0.5 text-xs text-[#b3cae1]">根据你的偏好预设筛选条件，而非承诺收益</p></div></div>
          </div>
          <p className="relative mt-12 mb-0 text-[0.6875rem] leading-5 text-[#93b0ce]">市场有风险，投资需谨慎。平台内容不构成任何投资建议或收益承诺。</p>
        </aside>

        <section className="px-6 py-8 sm:px-11 sm:py-10">
          <div className="flex items-start justify-between gap-3 mb-7">
            <div><h2 className="m-0 text-[1.55rem] leading-tight font-semibold text-[var(--color-text)]">{isLogin ? '欢迎回来' : '创建你的推荐画像'}</h2><p className="m-0 mt-1.5 text-sm text-[var(--color-text-muted)]">{isLogin ? '登录后继续查看组合与报告' : '约 1 分钟完成，之后可按偏好探索基金'}</p></div>
            {!isLogin && <span className="text-xs font-medium text-primary bg-primary-100 rounded-full px-2.5 py-1">步骤 1 / 1</span>}
          </div>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-[var(--color-text)]">用户名<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" maxLength={32} placeholder="3–32 个字符" className="h-11 px-3 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
              <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-[var(--color-text)]">密码<div className="relative"><input value={password} onChange={(e) => setPassword(e.target.value)} type={showPwd ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder="至少 6 位" className="w-full h-11 px-3 pr-10 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /><button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-[var(--color-text-subtle)]" aria-label={showPwd ? '隐藏密码' : '显示密码'}>{showPwd ? '隐藏' : '显示'}</button></div></label>
            </div>

            {!isLogin && <>
              <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-[var(--color-text)]">确认密码<input value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} type={showPwd ? 'text' : 'password'} autoComplete="new-password" placeholder="再次输入密码" className="h-11 px-3 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>
              <fieldset className="border-0 p-0 m-0"><legend className="text-[0.8125rem] font-semibold text-[var(--color-text)] mb-2">你的风险偏好</legend><div className="grid grid-cols-3 gap-2">{riskChoices.map((item) => <button type="button" key={item.value} onClick={() => setRisk(item.value)} className={`text-left rounded-lg border px-3 py-3 transition-all ${risk === item.value ? item.tone + ' ring-1 ring-current' : 'border-[var(--color-border)] hover:border-primary bg-[var(--color-surface)]'}`}><span className="block text-xs font-semibold">{item.title}</span><span className="block mt-1 text-[.6875rem] leading-4 text-[var(--color-text-muted)]">{item.desc}</span></button>)}</div></fieldset>
              <div className="grid sm:grid-cols-2 gap-4"><label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-[var(--color-text)]">预计持有多久<select value={horizon} onChange={(e) => setHorizon(e.target.value)} className="h-11 px-3 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm outline-none focus:border-primary">{horizons.map((item) => <option key={item}>{item}</option>)}</select></label><label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-[var(--color-text)]">主要投资目标<select value={goal} onChange={(e) => setGoal(e.target.value)} className="h-11 px-3 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-sm outline-none focus:border-primary">{goals.map((item) => <option key={item}>{item}</option>)}</select></label></div>
              <div className="rounded-md border border-accent/30 bg-accent/10 px-3 py-2.5 text-xs leading-5 text-[var(--color-text-muted)]"><b className="text-[var(--color-text)]">推荐说明：</b>注册后会基于上述选择预设基金筛选条件。它不构成投资建议，基金过往表现不代表未来收益。</div>
            </>}

            {error && <div className="rounded-md border border-down/30 bg-down-bg/50 px-3 py-2.5 text-sm text-down">{error}</div>}
            <button type="submit" disabled={loading} className="w-full h-11 mt-1 inline-flex items-center justify-center gap-2 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-800 disabled:opacity-60 transition-colors">{loading && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}{loading ? '处理中…' : isLogin ? '登录并继续' : '创建账户，查看推荐'}</button>
          </form>
          <div className="mt-6 flex items-center justify-between text-[.8125rem] text-[var(--color-text-muted)]"><Link href="/" className="hover:text-primary">← 返回首页</Link>{isLogin ? <span>没有账户？<Link href="/register" className="ml-1 text-primary font-medium hover:underline">免费注册</Link></span> : <span>已有账户？<Link href="/login" className="ml-1 text-primary font-medium hover:underline">去登录</Link></span>}</div>
        </section>
      </div>
    </main>
  );
}
