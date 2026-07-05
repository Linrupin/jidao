'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';

const NAV_ITEMS = [
  {
    key: 'home',
    href: '/',
    label: '首页',
    icon: (
      <>
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M9.5 21v-6h5v6" />
      </>
    ),
  },
  {
    key: 'report',
    href: '/report',
    label: '组合分析',
    icon: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="1.5" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h5" />
      </>
    ),
  },
  {
    key: 'history',
    href: '/history',
    label: '历史报告',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    key: 'news',
    href: '/news',
    label: '财经资讯',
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
    key: 'funds',
    href: '/funds',
    label: '基金库',
    icon: (
      <>
        <ellipse cx="12" cy="6" rx="8" ry="3" />
        <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
        <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
      </>
    ),
  },
];

export default function Sidebar({ active }: { active: string }) {
  const router = useRouter();
  const { user, logout, hydrated } = useAuth();

  // 退出登录：清空 auth store 后跳回首页
  const handleLogout = () => {
    logout();
    router.push('/');
  };

  // 取用户名首字符作为头像占位
  const avatarText = user?.username ? user.username.charAt(0).toUpperCase() : '?';

  return (
    <aside className="flex flex-col bg-[var(--color-surface)] border-r border-[var(--color-border)] h-[calc(100vh-36px)] sticky top-9 shrink-0 w-[220px]">
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-[18px] py-[18px] pb-4 border-b border-[var(--color-border)]">
        <span className="w-[30px] h-[30px] grid place-items-center bg-primary rounded-[4px] text-accent shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 17l5-5 4 3 6-7" />
            <path d="M3 21h18" />
          </svg>
        </span>
        <span className="text-[1.25rem] leading-[1.4] font-semibold text-[var(--color-text)]">Fund Insight</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2.5 overflow-y-auto">
        <div className="px-[18px] pt-2.5 pb-1.5 text-[0.6875rem] leading-none tracking-[0.06em] uppercase font-medium text-[var(--color-text-subtle)]">
          导航
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3 px-[18px] py-2.5 my-px text-[0.875rem] font-medium border-l-[3px] transition-colors ${
                isActive
                  ? 'bg-[#E8EEF4] text-primary border-accent font-semibold'
                  : 'text-[var(--color-text-muted)] border-transparent hover:bg-[#F4F7FA] hover:text-[var(--color-text)]'
              }`}
            >
              <svg
                className="w-[18px] h-[18px] shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {item.icon}
              </svg>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User —— 登录状态切换 */}
      <div className="flex items-center gap-2.5 px-[14px] py-3 border-t border-[var(--color-border)] bg-[var(--color-surface-2)]">
        {hydrated && user ? (
          <>
            {/* 已登录：用户名首字母头像 */}
            <span
              className="w-9 h-9 rounded-full grid place-items-center text-white font-semibold text-[13px] shrink-0 shadow-sm"
              style={{ background: 'linear-gradient(135deg,#1E4A7A 0%,#C8A24B 100%)' }}
            >
              {avatarText}
            </span>
            <span className="flex flex-col leading-[1.25] min-w-0 flex-1">
              <span className="text-[0.8125rem] font-semibold text-[var(--color-text)] truncate">
                {user.username}
              </span>
              <span className="text-[0.6875rem] text-[var(--color-text-subtle)] tracking-[0.02em]">
                已登录
              </span>
            </span>
            {/* 退出按钮 */}
            <button
              type="button"
              onClick={handleLogout}
              title="退出登录"
              aria-label="退出登录"
              className="shrink-0 w-8 h-8 grid place-items-center text-[var(--color-text-muted)] hover:text-[var(--color-down)] hover:bg-[var(--color-down-bg)] rounded-md transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </>
        ) : (
          <>
            {/* 未登录：访客 + 登录按钮 */}
            <span
              className="w-9 h-9 rounded-full grid place-items-center text-[var(--color-text-subtle)] font-semibold text-[13px] shrink-0 bg-[var(--color-primary-tint-8)]"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <span className="flex flex-col leading-[1.25] min-w-0 flex-1">
              <span className="text-[0.8125rem] font-semibold text-[var(--color-text)] truncate">访客</span>
              <span className="text-[0.6875rem] text-[var(--color-text-subtle)] tracking-[0.02em]">未登录</span>
            </span>
            <Link
              href="/login"
              className="shrink-0 inline-flex items-center justify-center h-8 px-3 rounded-md bg-primary text-white text-[0.75rem] font-medium hover:bg-[var(--color-primary-tint-2)] transition-colors"
            >
              登录
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
