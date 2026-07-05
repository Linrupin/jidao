'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';

/**
 * 路由守卫：未登录用户访问受保护页面时重定向到 /login
 * - 等 auth store hydrate 完成后再判断（避免 SSR 阶段 token 尚未恢复时误判）
 * - 重定向时携带 redirect 参数，登录成功后可跳回原页面
 *
 * 用法：在需要登录的页面外层包裹 <RequireAuth>...</RequireAuth>
 */
export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, hydrated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // 必须等 hydrate 完成（首次加载从 localStorage 恢复 token + 调 /auth/me 校验）
    if (!hydrated) return;
    // hydrate 完成后仍然没有 user → 未登录，重定向
    if (!user) {
      const redirect = encodeURIComponent(pathname || '/');
      router.replace(`/login?redirect=${redirect}`);
    }
  }, [hydrated, user, router, pathname]);

  // hydrate 未完成时显示加载态（防止页面内容闪烁）
  if (!hydrated || !user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-[var(--color-text-muted)]">
          <svg className="animate-spin text-primary" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" /><path d="M21 3v6h-6" />
          </svg>
          <span className="text-sm">加载中…</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
