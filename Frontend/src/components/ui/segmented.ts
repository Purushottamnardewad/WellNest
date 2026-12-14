/** A row of options where one is chosen. Works for Radix tabs and for buttons with aria-pressed. */
export const SEGMENTED_TRACK = 'inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5';

export const SEGMENTED_ITEM =
  'focus-ring inline-flex h-9 items-center justify-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50 sm:h-8 ' +
  'data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs dark:data-[state=active]:bg-accent ' +
  'aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-accent';
