import MarketTicker from './MarketTicker';
import Sidebar from './Sidebar';

export default function AppShell({
  children,
  activeNav,
}: {
  children: React.ReactNode;
  activeNav: string;
}) {
  return (
    <div className="flex min-h-screen">
      <div className="flex flex-col flex-1">
        <MarketTicker />
        <div className="flex flex-1">
          <Sidebar active={activeNav} />
          <main className="flex-1 p-6 lg:px-7 lg:py-6 bg-[var(--color-bg)] overflow-auto min-w-0">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
