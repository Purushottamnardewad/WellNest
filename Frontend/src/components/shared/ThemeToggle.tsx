import { Monitor, Moon, Sun } from 'lucide-react';
import { SEGMENTED_ITEM, SEGMENTED_TRACK } from '@/components/ui/segmented';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

const THEMES = [
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
  { value: 'default', label: 'Match my device', Icon: Monitor },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className={SEGMENTED_TRACK}>
      {THEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className={cn(SEGMENTED_ITEM, 'size-9 px-0 sm:size-7')}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
