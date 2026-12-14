import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, CircleAlert, Inbox } from 'lucide-react';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { SEGMENTED_ITEM, SEGMENTED_TRACK } from '@/components/ui/segmented';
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
    <div role="group" aria-label={label} className={cn(SEGMENTED_TRACK, 'flex-wrap')}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={SEGMENTED_ITEM}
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
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="w-auto"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </NativeSelect>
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

  return <SearchInput label={placeholder} value={text} onChange={setText} />;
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
  if (error) return (
    <div className="p-4 sm:p-5">
      <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>
    </div>
  );
  if (!hasData) return <PageLoader />;
  if (isEmpty) return <EmptyState icon={<Inbox />} title={empty} />;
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
    <nav aria-label="Pages" className="flex items-center justify-between gap-4 border-t px-4 py-2.5">
      <span className="text-xs tabular-nums text-muted-foreground">Page {page} of {pages} ({total} in total)</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft /> Previous
        </Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
