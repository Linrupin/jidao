'use client';
// 登录/注册共用的表单卡片组件，通过 mode prop 区分
// 注册模式额外要求「确认密码」字段；登录/注册均支持 ?redirect=/xxx 登录后跳回
import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from './AuthProvider';
import { login, register } from '@/lib/api';

interface Props {
  mode: 'login' | 'register';
}

export default function AuthForm({ mode }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setAuth } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState(''); // 注册模式：确认密码
  const [showPwd, setShowPwd] = useState(false); // 密码显示/隐藏
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLogin = mode === 'login';
  const title = isLogin ? '欢迎回来' : '创建账户';
  const subtitle = isLogin ? '登录后可保存持仓并查看历史分析报告' : '注册后即可享受云端持仓同步与历史报告';

  // 从 query 取 redirect 地址；做白名单校验，防止开放重定向
  const safeRedirect = (): string => {
    const raw = searchParams.get('redirect') || '';
    // 仅允许站内绝对路径（以 / 开头且不是 //）
    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
    return '/report';
  };

  // 前端校验：用户名 3-32 字符；密码 ≥6 位；注册需两次密码一致
  const validate = (): string | null => {
    if (username.trim().length < 3 || username.trim().length > 32) {
      return '用户名需 3-32 个字符';
    }
    if (password.length < 6) {
      return '密码至少 6 位';
    }
    if (!isLogin && password !== confirmPwd) {
      return '两次输入的密码不一致';
    }
    return null;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      return;
    }
    setLoading(true);
    try {
      const resp = isLogin
        ? await login(username.trim(), password)
        : await register(username.trim(), password);
      // 写入 auth store（内部会同步 localStorage 的 fi-token）
      setAuth(resp.token, resp.user);
      // 跳转：优先 redirect query，否则默认 /report
      router.push(safeRedirect());
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-bg)]">
      <div
        className="w-full bg-[var(--color-surface)] rounded-[12px] shadow-[var(--shadow-lg)] border border-[var(--color-border)] p-8"
        style={{ maxWidth: 400 }}
      >
        {/* Logo + 标题 */}
        <div className="flex flex-col items-center text-center mb-6">
          <span
            className="w-12 h-12 grid place-items-center bg-primary rounded-[8px] text-accent shadow-sm mb-3"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 17l5-5 4 3 6-7" />
              <path d="M3 21h18" />
            </svg>
          </span>
          <h1 className="text-[1.375rem] font-semibold m-0 text-[var(--color-text)] leading-tight">
            {title}
          </h1>
          <p className="text-[0.8125rem] text-[var(--color-text-muted)] mt-1.5 m-0">{subtitle}</p>
        </div>

        {/* 表单 */}
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          {/* 用户名 */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="username" className="text-[0.8125rem] font-medium text-[var(--color-text)]">
              用户名
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="3-32 个字符"
              maxLength={32}
              className="h-11 px-3.5 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[0.875rem] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:border-primary focus:ring-2 focus:ring-[var(--color-primary-tint-8)] transition-colors"
            />
          </div>

          {/* 密码 + 显示/隐藏眼睛 */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-[0.8125rem] font-medium text-[var(--color-text)]">
              密码
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPwd ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                className="w-full h-11 px-3.5 pr-11 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[0.875rem] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:border-primary focus:ring-2 focus:ring-[var(--color-primary-tint-8)] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? '隐藏密码' : '显示密码'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 grid place-items-center text-[var(--color-text-subtle)] hover:text-[var(--color-text)] transition-colors"
              >
                {showPwd ? (
                  // 眼睛-睁开
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  // 眼睛-闭
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.6 19.6 0 0 1 4.22-5.06" />
                    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a19.5 19.5 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12A3 3 0 1 1 9.88 9.88" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* 注册模式：确认密码 */}
          {!isLogin && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirmPwd" className="text-[0.8125rem] font-medium text-[var(--color-text)]">
                确认密码
              </label>
              <input
                id="confirmPwd"
                type={showPwd ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="再次输入密码"
                className="h-11 px-3.5 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[0.875rem] text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none focus:border-primary focus:ring-2 focus:ring-[var(--color-primary-tint-8)] transition-colors"
              />
            </div>
          )}

          {/* 错误提示 */}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-md border border-[var(--color-down)]/30 bg-[var(--color-down-bg)] text-[0.8125rem] text-[var(--color-down)]">
              <svg className="mt-0.5 shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
              </svg>
              <span className="flex-1">{error}</span>
            </div>
          )}

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={loading}
            className="h-11 mt-1 inline-flex items-center justify-center gap-2 bg-primary text-white rounded-md text-[0.9375rem] font-semibold hover:bg-[var(--color-primary-tint-2)] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {loading && (
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
              </svg>
            )}
            {loading ? '处理中…' : isLogin ? '登 录' : '注 册'}
          </button>
        </form>

        {/* 底部切换链接 */}
        <div className="mt-6 text-center text-[0.8125rem] text-[var(--color-text-muted)]">
          {isLogin ? (
            <>
              还没有账户？
              <Link href="/register" className="ml-1 text-primary font-medium hover:underline">
                立即注册
              </Link>
            </>
          ) : (
            <>
              已有账户？
              <Link href="/login" className="ml-1 text-primary font-medium hover:underline">
                去登录
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
