const SIZE = 96;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

/** A place in a queue. The ring fills up as the patient's turn gets closer. */
export function QueueRing({ position, total, isLive }: { position: number; total: number; isLive: boolean }) {
  const progress = isLive || total < 1 ? 1 : Math.min(Math.max((total - position + 1) / total, 0), 1);

  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-90" fill="none" strokeWidth={STROKE} aria-hidden>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} className="stroke-border" />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - progress)}
          className="stroke-primary [transition:stroke-dashoffset_400ms_cubic-bezier(0.16,1,0.3,1)]"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-3xl font-semibold tabular-nums">
        {isLive ? 'Now' : `#${position}`}
      </span>
    </div>
  );
}
