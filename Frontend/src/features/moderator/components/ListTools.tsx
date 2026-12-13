import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Option<T extends string> {
  value: T;
  label: string;
}

/** A row of buttons where one is chosen. */
export function FilterTabs<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'px-3 py-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === option.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function FilterSelect<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}

/** Waits for a pause in typing before searching. */
export function SearchBox({ placeholder, onSearch }: { placeholder: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState('');
  const search = useRef(onSearch);
  const sent = useRef('');

  useEffect(() => {
    search.current = onSearch;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (text.trim() === sent.current) return;
      sent.current = text.trim();
      search.current(sent.current);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [text]);

  return (
    <div className="relative w-full sm:w-72">
      <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="pl-9"
      />
    </div>
  );
}

/** Shows the list, or why there isn't one. */
export function ListArea({ loading, error, isEmpty, empty, hasData, children }: {
  loading: boolean;
  error: string;
  isEmpty: boolean;
  empty: string;
  hasData: boolean;
  children: ReactNode;
}) {
  if (error) return <p role="alert" className="p-8 text-center text-sm text-red-700 dark:text-red-300">{error}</p>;
  if (!hasData) {
    return (
      <div role="status" aria-label="Loading" className="flex justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (isEmpty) return <p className="p-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return <div aria-busy={loading} className={cn('transition-opacity', loading && 'opacity-60')}>{children}</div>;
}

export function Pager({ page, pages, total, onChange }: {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  // The last item on the last page was just removed
  useEffect(() => {
    if (page > pages) onChange(pages);
  }, [page, pages, onChange]);

  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t border-border px-4 py-3 text-sm">
      <span className="text-muted-foreground">Page {page} of {pages} ({total} in total)</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft className="mr-1 h-4 w-4" /> Previous
        </Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
