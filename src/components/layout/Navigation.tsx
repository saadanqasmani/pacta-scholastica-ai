import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { NAV_GROUPS, groupForPath } from './navConfig';

const COLLAPSE_KEY = 'iris-sidebar-collapsed';

/** One colour per window, so each part of the office is easy to spot. */
const GROUP_TONE: Record<string, { tile: string; text: string; bar: string; bg: string }> = {
  overview: { tile: 'bg-violet-500', text: 'text-violet-700 dark:text-violet-300', bar: 'border-violet-300 dark:border-violet-700', bg: 'bg-violet-50/70 dark:bg-violet-950/30' },
  iar: { tile: 'bg-blue-500', text: 'text-blue-700 dark:text-blue-300', bar: 'border-blue-300 dark:border-blue-700', bg: 'bg-blue-50/70 dark:bg-blue-950/30' },
  mobility: { tile: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', bar: 'border-emerald-300 dark:border-emerald-700', bg: 'bg-emerald-50/70 dark:bg-emerald-950/30' },
  recruitment: { tile: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', bar: 'border-amber-300 dark:border-amber-700', bg: 'bg-amber-50/70 dark:bg-amber-950/30' },
  system: { tile: 'bg-slate-500', text: 'text-slate-700 dark:text-slate-300', bar: 'border-slate-300 dark:border-slate-600', bg: 'bg-slate-100/70 dark:bg-slate-800/40' },
};
const OPEN_KEY = 'iris-sidebar-open';

function readOpen(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY) || '{}');
  } catch {
    return {};
  }
}

/** Every window as its own collapsible section with its screens inside. */
export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const active = groupForPath(pathname);
  const [open, setOpen] = useState<Record<string, boolean>>(readOpen);
  const isOpen = (key: string) => open[key] ?? key === active.key;
  const toggle = (key: string) =>
    setOpen((o) => {
      const next = { ...o, [key]: !(o[key] ?? key === active.key) };
      try {
        localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable */
      }
      return next;
    });

  return (
    <nav aria-label="Windows" data-tour="windows" className={collapsed ? 'space-y-2' : 'space-y-2.5'}>
      {NAV_GROUPS.map((g) => {
        const GroupIcon = g.icon;
        const tone = GROUP_TONE[g.key] ?? GROUP_TONE.system;
        const isGroup = g.key === active.key;
        const expanded = collapsed || isOpen(g.key);
        return (
          <section
            key={g.key}
            data-tour-window={g.key}
            data-testid={`nav-section-${g.key}`}
            className={cn('rounded-2xl', collapsed ? 'py-1' : 'p-1.5', isGroup ? tone.bg : 'bg-white/30 dark:bg-white/[0.03]')}
          >
            {collapsed ? (
              <div className="flex justify-center pb-1" title={g.label}>
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg text-white', tone.tile)}>
                  <GroupIcon className="h-3.5 w-3.5" />
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => toggle(g.key)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition hover:bg-white/50 dark:hover:bg-white/5"
              >
                <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white shadow-sm', tone.tile)}>
                  <GroupIcon className="h-4 w-4" />
                </span>
                <span className={cn('min-w-0 flex-1 truncate text-[13px] font-semibold', isGroup ? tone.text : 'text-foreground')}>
                  {g.label}
                </span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', expanded ? 'rotate-180' : '')} />
              </button>
            )}
            {expanded && (
              <div
                className={cn('space-y-0.5', collapsed ? '' : cn('ml-[1.1rem] mt-1 border-l-2 pl-2', tone.bar))}
                data-tour={isGroup ? 'tabs' : undefined}
              >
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
                        collapsed ? 'mx-auto h-9 w-9 justify-center' : 'px-2.5 py-1.5',
                        isActive
                          ? cn('glass-active', tone.text)
                          : 'text-muted-foreground hover:bg-white/60 hover:text-foreground dark:hover:bg-white/5'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </section>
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
        collapsed ? 'w-[5rem]' : 'w-[17.5rem]'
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
