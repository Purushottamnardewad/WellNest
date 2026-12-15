import type { CSSProperties } from 'react';
import { Toaster } from 'sonner';
import { useTheme } from '@/context/ThemeContext';

// Sonner's own styles win over classes, but they read these
const COLOURS = {
  '--normal-bg': 'hsl(var(--popover))',
  '--normal-text': 'hsl(var(--popover-foreground))',
  '--normal-border': 'hsl(var(--border))',
  '--border-radius': 'var(--radius)',
  fontFamily: 'inherit',
} as CSSProperties;

/** Short messages in the corner, in the same theme as the page. */
export function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme === 'default' ? 'system' : theme}
      position="bottom-right"
      style={COLOURS}
      toastOptions={{
        classNames: {
          toast: '!text-sm !shadow-md',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
          warning: '[&_[data-icon]]:text-warning',
        },
      }}
    />
  );
}
