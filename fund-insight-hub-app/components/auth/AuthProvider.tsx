'use client';
// 全局认证上下文：在 React 树里暴露 auth store，并在客户端首次加载时触发 hydrate
import { useEffect, createContext, useContext } from 'react';
import { useAuthStore } from '@/lib/auth-store';

// AuthStoreType：auth store 的完整 state 形状（含 token/user/actions）
type AuthStoreType = {
  user: { id: number; username: string } | null;
  token: string | null;
  hydrated: boolean;
  setAuth: (token: string, user: { id: number; username: string }) => void;
  logout: () => void;
  hydrate: () => Promise<void>;
};

// 初始 noop context（未挂载 Provider 时给出可空值，避免 useContext 抛错）
const noopStore: AuthStoreType = {
  user: null,
  token: null,
  hydrated: false,
  setAuth: () => {},
  logout: () => {},
  hydrate: async () => {},
};

const AuthCtx = createContext<AuthStoreType>(noopStore);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // 直接用整个 store 作为 context value；zustand 的 useAuthStore() 不带 selector 返回完整 state
  // 每次 state 变化都会让所有 useAuth() 消费者重渲染（这里可接受，因为 auth 变化很低频）
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setAuth = useAuthStore((s) => s.setAuth);
  const logout = useAuthStore((s) => s.logout);
  const hydrate = useAuthStore((s) => s.hydrate);

  // 客户端首次加载时调用一次 hydrate：校验 token 有效性
  useEffect(() => {
    hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: AuthStoreType = { user, token, hydrated, setAuth, logout, hydrate };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/** 在任意子组件里访问 auth 状态与 actions */
export function useAuth(): AuthStoreType {
  return useContext(AuthCtx);
}
