import { Toaster } from 'sonner';
import { useTheme } from '@/context/ThemeContext';

/** Short messages in the corner, in the same theme as the page. */
export function Toasts() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme === 'default' ? 'system' : theme}
      position="top-right"
      toastOptions={{
        classNames: {
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
          warning: '[&_[data-icon]]:text-warning',
        },
      }}
    />
  );
}
