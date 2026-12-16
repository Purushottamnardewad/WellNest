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
    <div className={SEGMENTED_TRACK}>
      {THEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          title={label}
          aria-pressed={theme === value}
          onClick={(e) => theme !== value && revealFrom(e.currentTarget, () => setTheme(value))}
          className={cn(SEGMENTED_ITEM, 'size-9 px-0 sm:size-7')}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
