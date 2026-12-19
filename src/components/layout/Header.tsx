import { useEffect, useState } from 'react';
import { syncStatusBar } from '@/lib/nativeShell';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import {
  Eye,
  ChevronDown,
  LogOut,
  Check,
  Building2,
  Sun,
  Moon,
  Monitor,
  Globe,
  Compass,
  Mail,
  Menu,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { SidebarNav } from './Navigation';
import { emailUnderDevelopment } from '@/components/email/ConnectEmail';
import { useAuth } from '@/contexts/AuthContext';
import { useUniversity } from '@/contexts/UniversityContext';
import { useLanguage, Language, languageNames } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { groupForPath } from './navConfig';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { startTour } from '@/components/tour/tourSteps';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

/** Permanent "Take the tour" control: replays the guided walkthrough. */
function TourButton() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={startTour}
          data-tour="tour-button"
          aria-label="Take the tour"
          className="glass-pill hidden h-10 shrink-0 items-center justify-center gap-1.5 px-2.5 text-sm font-medium text-primary transition hover:brightness-105 sm:flex 2xl:px-3.5"
        >
          <Compass className="h-4 w-4" />
          <span className="hidden 2xl:inline">Tour</span>
        </button>
      </TooltipTrigger>
      <TooltipContent>Take the tour</TooltipContent>
    </Tooltip>
  );
}

const LANGS: Language[] = ['en', 'tr', 'de', 'ar'];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

/** Searchable institution switcher for master accounts. */
function UniversitySwitcher({ compact }: { compact?: boolean }) {
  const { selectedUniversity, setSelectedUniversity, universities, isLoading } = useUniversity();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const isTurkish = (c: string) => c === 'Turkey' || c === 'Türkiye';
  const groups = [
    { label: t('header.turkishUniversities'), list: universities.filter((u) => isTurkish(u.country)) },
    { label: t('header.internationalUniversities'), list: universities.filter((u) => !isTurkish(u.country)) },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={isLoading}
          aria-label={t('header.selectUniversity')}
          className={cn(
            'glass-pill flex items-center gap-2 text-left text-sm transition hover:brightness-105',
            compact ? 'h-10 w-10 justify-center' : 'h-10 max-w-[15rem] pl-1.5 pr-3 2xl:max-w-[18rem]'
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
            {selectedUniversity ? initials(selectedUniversity.name) : <Building2 className="h-4 w-4" />}
          </span>
          {!compact && (
            <>
              <span className="min-w-0 flex-1 truncate font-medium">
                {isLoading ? t('header.loading') : selectedUniversity?.name || t('header.selectUniversity')}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <Command className="bg-transparent">
          <CommandInput placeholder="Search universities…" />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>No university found.</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g.label} heading={g.label}>
                {g.list.map((u) => (
                  <CommandItem
                    key={u.id}
                    value={`${u.name} ${u.country}`}
                    onSelect={() => {
                      setSelectedUniversity(u);
                      setOpen(false);
                    }}
                    className="rounded-lg"
                  >
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{u.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {u.country} · {u.type}
                      </span>
                    </div>
                    {selectedUniversity?.id === u.id && <Check className="h-4 w-4 text-primary" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  if (!user) return null;
  const name = profile?.full_name || user.email || 'Account';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          data-tour="account"
          type="button"
          aria-label="Account menu"
          className="glass-pill flex h-10 w-10 items-center justify-center text-sm font-semibold text-primary"
        >
          {initials(name) || 'U'}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="truncate text-sm font-medium">{name}</div>
          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            {theme === 'dark' ? <Moon className="mr-2 h-4 w-4" /> : theme === 'light' ? <Sun className="mr-2 h-4 w-4" /> : <Monitor className="mr-2 h-4 w-4" />}
            Appearance
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {[
              { v: 'light', label: 'Light', icon: Sun },
              { v: 'dark', label: 'Dark', icon: Moon },
              { v: 'system', label: 'Match device', icon: Monitor },
            ].map(({ v, label, icon: Icon }) => (
              <DropdownMenuItem key={v} onClick={() => setTheme(v)}>
                <Icon className="mr-2 h-4 w-4" />
                {label}
                {theme === v && <Check className="ml-auto h-4 w-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Globe className="mr-2 h-4 w-4" />
            {languageNames[language]}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {LANGS.map((l) => (
              <DropdownMenuItem key={l} onClick={() => setLanguage(l)}>
                {languageNames[l]}
                {language === l && <Check className="ml-auto h-4 w-4" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onClick={startTour}>
          <Compass className="mr-2 h-4 w-4" />
          Take the tour
        </DropdownMenuItem>
        <DropdownMenuItem onClick={emailUnderDevelopment}>
          <Mail className="mr-2 h-4 w-4" />
          Connect email
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await signOut();
            navigate('/auth');
          }}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          {t('header.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header() {
  const { pathname } = useLocation();
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    void syncStatusBar(resolvedTheme === 'dark');
  }, [resolvedTheme]);
  const { selectedUniversity, isMaster } = useUniversity();
  const active = groupForPath(pathname);
  const [drawer, setDrawer] = useState(false);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 md:px-4">
      <div className="glass-strong flex h-16 items-center gap-2 rounded-[22px] px-3 sm:gap-3 md:px-4">
        {/* Phone and tablet: open every window and screen in a drawer */}
        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-label="Open menu"
          data-testid="menu-button"
          className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Sheet open={drawer} onOpenChange={setDrawer}>
          <SheetContent side="left" className="flex h-[100dvh] max-h-[100dvh] w-[17rem] flex-col p-0">
            <SheetTitle className="sr-only">IRIS menu</SheetTitle>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10 pt-12" data-testid="menu-drawer">
              <SidebarNav onNavigate={() => setDrawer(false)} />
            </div>
          </SheetContent>
        </Sheet>
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-blue-500 to-violet-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_16px_-6px_hsl(var(--primary)/0.7)]">
            <Eye className="h-5 w-5 text-white" />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight">IRIS</span>
            <span className="hidden text-[11px] text-muted-foreground xl:block">
              International Relations Intelligent System
            </span>
            <span className="hidden text-[11px] text-muted-foreground sm:block xl:hidden">{active.label}</span>
          </span>
        </Link>

        {/* Right cluster */}
        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <CommandPalette />
          <TourButton />
          {isMaster ? (
            <>
              <div className="hidden sm:block" data-tour="institution">
                <UniversitySwitcher />
              </div>
              <div className="sm:hidden" data-tour="institution">
                <UniversitySwitcher compact />
              </div>
            </>
          ) : (
            <div data-tour="institution" className="glass-pill hidden h-10 max-w-[16rem] items-center gap-2 pl-1.5 pr-3 text-sm sm:flex">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                {selectedUniversity ? initials(selectedUniversity.name) : '—'}
              </span>
              <span className="truncate font-medium">{selectedUniversity?.name ?? '—'}</span>
            </div>
          )}
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
