import { Stethoscope } from 'lucide-react';

/** The logo. "WellNest" should be written next to it. */
export function BrandMark() {
  return (
    <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground" aria-hidden>
      <Stethoscope className="size-4" />
    </span>
  );
}
