import { Suspense } from 'react';
import AuthForm from '@/components/auth/AuthForm';

// 登录页：独立全屏布局（不套 AppShell/Sidebar）
// 用 Suspense 包裹是因为 AuthForm 内部用了 useSearchParams()，
// Next.js 14 App Router 要求该 hook 必须在 Suspense 边界内使用。
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
