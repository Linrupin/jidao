import { Suspense } from 'react';
import AuthForm from '@/components/auth/AuthForm';

// 注册页：独立全屏布局（不套 AppShell/Sidebar）
// 用 Suspense 包裹是因为 AuthForm 内部用了 useSearchParams()。
export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
