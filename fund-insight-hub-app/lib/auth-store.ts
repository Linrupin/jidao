// 用户认证 store —— token / 用户信息持久化到 localStorage
// 同时维护 localStorage 里的 fi-token，便于 lib/api.ts 的 authHeader() 读取
'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AuthUser } from './api';
import { fetchMe } from './api';

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  hydrated: boolean; // 是否已经执行过 hydrate（防止重复请求）
  /** 登录/注册成功后写入 token 和 user */
  setAuth: (token: string, user: AuthUser) => void;
  /** 退出登录：清空一切 */
  logout: () => void;
  /** 客户端首次加载时调用：用 token 调 /auth/me 校验有效性，无效则 logout */
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      hydrated: false,
      setAuth: (token, user) => {
        // 同步写入 localStorage 供 lib/api.ts 的 authHeader() 使用
        if (typeof window !== 'undefined') {
          localStorage.setItem('fi-token', token);
        }
        set({ token, user });
      },
      logout: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('fi-token');
        }
        set({ token: null, user: null });
      },
      hydrate: async () => {
        // 已经 hydrate 过则跳过
        if (get().hydrated) return;
        set({ hydrated: true });
        const token = get().token;
        if (!token) return;
        // 调 /auth/me 校验 token 有效性
        const me = await fetchMe();
        if (!me) {
          // token 已失效，清理
          get().logout();
        } else {
          set({ user: me });
        }
      },
    }),
    {
      name: 'fi-auth', // persist key
      storage: createJSONStorage(() => localStorage),
      // 只持久化 token 和 user，不持久化 hydrated
      partialize: (s) => ({ token: s.token, user: s.user }),
    }
  )
);
