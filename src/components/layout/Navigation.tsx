import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { NAV_GROUPS, groupForPath } from './navConfig';

const COLLAPSE_KEY = 'iris-sidebar-collapsed';

/** Every window and screen as one list (desktop sidebar and phone drawer). */
export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const active = groupForPath(pathname);
  return (
    <nav aria-label="Windows" data-tour="windows" className="space-y-3">
      {NAV_GROUPS.map((g) => {
        const GroupIcon = g.icon;
        const isGroup = g.key === active.key;
        return (
          <div key={g.key} data-tour-window={g.key}>
            {collapsed ? (
              <div className="mx-auto my-1 h-px w-6 bg-border" aria-hidden />
            ) : (
              <div
                className={cn(
                  'flex items-center gap-2 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide',
                  isGroup ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                <GroupIcon className="h-3.5 w-3.5" />
                {g.label}
              </div>
            )}
            <div className="space-y-0.5" data-tour={isGroup ? 'tabs' : undefined}>
              {g.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.to;
                const label = t(item.labelKey);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onNavigate}
                    title={collapsed ? `${g.label}: ${label}` : undefined}
                    aria-label={collapsed ? label : undefined}
                    data-tour-tab={item.to}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl text-sm font-medium transition-all',
                      collapsed ? 'h-10 w-10 justify-center mx-auto' : 'px-3 py-2',
                      isActive
                        ? 'glass-active text-primary'
                        : 'text-muted-foreground hover:bg-white/50 hover:text-foreground dark:hover:bg-white/5'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}

/** Collapsible left sidebar for laptops and desktops. */
export function Sidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1');
      } catch {
        /* storage unavailable */
      }
      return !c;
    });
  };
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside
      className={cn(
        'sticky top-[5.75rem] hidden h-[calc(100dvh-6.5rem)] shrink-0 pl-4 transition-[width] duration-200 lg:block',
        collapsed ? 'w-[5rem]' : 'w-[15.5rem]'
      )}
    >
      <div className="glass-strong flex h-full flex-col rounded-[22px] py-3">
        <div className={cn('flex px-2 pb-2', collapsed ? 'justify-center' : 'justify-end')}>
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? 'Open sidebar' : 'Close sidebar'}
            title={collapsed ? 'Open sidebar' : 'Close sidebar'}
            data-testid="sidebar-toggle"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-white/50 hover:text-foreground dark:hover:bg-white/5"
          >
            <Toggle className="h-4 w-4" />
          </button>
        </div>
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-2">
          <SidebarNav collapsed={collapsed} />
        </div>
      </div>
    </aside>
  );
}

/** Screen tabs for the active window (phones and tablets; the sidebar covers desktop). */
export function Navigation() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const active = groupForPath(pathname);
  if (active.items.length < 2) return null;

  return (
    <nav aria-label={active.label} data-tour="tabs" className="mx-auto mt-3 max-w-[1400px] px-3 md:px-4 lg:hidden">
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
        {active.items.map((item) => {
          const isActive = pathname === item.to;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              data-tour-tab={item.to}
              className={cn(
                'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-all',
                isActive
                  ? 'glass-pill glass-active text-primary'
                  : 'text-muted-foreground hover:bg-white/40 hover:text-foreground dark:hover:bg-white/5'
              )}
            >
              <Icon className="h-4 w-4" />
              {t(item.labelKey)}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

/** Floating glass tab bar for phones — the five windows within thumb reach. */
export function MobileTabBar() {
  const { pathname } = useLocation();
  const active = groupForPath(pathname);

  return (
    <nav
      aria-label="Windows"
      data-tour="windows"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 px-3 lg:hidden"
    >
      <div className="glass-strong mx-auto flex max-w-md items-stretch justify-between rounded-[26px] p-1.5">
        {NAV_GROUPS.map((g) => {
          const isActive = g.key === active.key;
          const Icon = g.icon;
          return (
            <NavLink
              key={g.key}
              to={g.items[0].to}
              aria-label={g.label}
              data-tour-window={g.key}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5 text-[10.5px] font-medium transition-all',
                isActive ? 'glass-active text-primary' : 'text-muted-foreground active:scale-95'
              )}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.25 : 1.75} />
              <span className="truncate">{g.short}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
