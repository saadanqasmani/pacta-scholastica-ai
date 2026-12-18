import { startTour } from '@/components/tour/tourSteps';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Compass, Plus, Search, Sparkles } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { NAV_GROUPS } from '@/components/layout/navConfig';
import { useLanguage } from '@/contexts/LanguageContext';
import { useUniversity } from '@/contexts/UniversityContext';
import { cn } from '@/lib/utils';

/** Opens Ask Otto, optionally with a question to send straight away. */
export function askIrisAbout(question?: string) {
  window.dispatchEvent(new CustomEvent('iris:ask', { detail: { question } }));
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Jump anywhere: every screen, every institution (for network accounts), and
 * "Ask Otto" with whatever was typed. Opens with ⌘K / Ctrl+K or the search
 * button in the header.
 */
export function CommandPalette({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { universities, setSelectedUniversity, isMaster } = useUniversity();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const run = (fn: () => void) => {
    setOpen(false);
    setQuery('');
    fn();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search IRIS"
        data-tour="search"
        className={cn(
          'glass-pill flex h-10 items-center gap-2 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground',
          className
        )}
      >
        <Search className="h-4 w-4" />
        <span className="hidden xl:inline">Search</span>
        <kbd className="hidden whitespace-nowrap rounded-md border bg-background/60 px-1.5 py-0.5 font-sans text-[10px] font-medium xl:inline">
          {isMac ? '⌘' : 'Ctrl'} K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search screens and institutions, or ask IRIS…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>Nothing matches. Press Enter to ask IRIS instead.</CommandEmpty>

          <CommandGroup heading="Ask Otto">
            <CommandItem
              forceMount
              value={`ask-iris ${query}`}
              onSelect={() => run(() => askIrisAbout(query.trim() || undefined))}
            >
              <Sparkles className="mr-2 h-4 w-4 text-primary" />
              {query.trim() ? (
                <span className="truncate">
                  Ask Otto: <span className="font-medium">{query.trim()}</span>
                </span>
              ) : (
                'Open Ask Otto'
              )}
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading="Go to">
            {NAV_GROUPS.flatMap((g) =>
              g.items.map((item) => {
                const Icon = item.icon;
                const label = t(item.labelKey);
                return (
                  <CommandItem
                    key={item.to}
                    value={`${label} ${g.label}`}
                    onSelect={() => run(() => navigate(item.to))}
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    {label}
                    <span className="ml-auto text-xs text-muted-foreground">{g.label}</span>
                  </CommandItem>
                );
              })
            )}
            <CommandItem value="add university partner new" onSelect={() => run(() => navigate('/add-university'))}>
              <Plus className="mr-2 h-4 w-4" />
              Add a university
            </CommandItem>
            <CommandItem value="take the tour guide walkthrough help" onSelect={() => run(startTour)}>
              <Compass className="mr-2 h-4 w-4" />
              Take the tour
            </CommandItem>
          </CommandGroup>

          {isMaster && universities.length > 0 && (
            <>
              <CommandSeparator />
              <CommandGroup heading="Switch institution">
                {universities.map((u) => (
                  <CommandItem
                    key={u.id}
                    value={`${u.name} ${u.country ?? ''} ${u.id}`}
                    onSelect={() => run(() => setSelectedUniversity(u))}
                  >
                    <Building2 className="mr-2 h-4 w-4" />
                    <span className="truncate">{u.name}</span>
                    <span className="ml-auto pl-2 text-xs text-muted-foreground">{u.country}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
