import { Moon, Sun } from 'lucide-react';
import { SEGMENTED_ITEM, SEGMENTED_TRACK } from '@/components/ui/segmented';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';
import { revealFrom } from '@/utils/revealFrom';

const THEMES = [
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    // data-theme-switch keeps it moving above the page reveal, see index.css
    <div data-theme-switch className={cn(SEGMENTED_TRACK, 'relative transition-colors duration-300')}>
      <span
        aria-hidden
        className={cn(
          'absolute left-0.5 top-0.5 size-9 rounded-md bg-card shadow-xs transition duration-300 ease-in-out dark:bg-accent sm:size-7',
          // Its own width plus the gap between the buttons
          theme === 'dark' && 'translate-x-[calc(100%+0.125rem)]'
        )}
      />
      {THEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={theme === value}
          onClick={(e) => theme !== value && revealFrom(e.currentTarget, () => setTheme(value))}
          className={cn(
            SEGMENTED_ITEM,
            'relative size-9 px-0 duration-300 sm:size-7',
            // The slider behind the buttons marks the chosen one
            'aria-pressed:bg-transparent aria-pressed:shadow-none dark:aria-pressed:bg-transparent'
          )}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
