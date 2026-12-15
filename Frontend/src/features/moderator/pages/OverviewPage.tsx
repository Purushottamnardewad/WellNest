import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, IndianRupee, ReceiptIndianRupee, Star, Stethoscope, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/EmptyState';
import { StarRating } from '@/components/shared/StarRating';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { statusLabel } from '@/components/shared/StatusBadge';
import { Toolbar } from '@/components/shared/Toolbar';
import { formatDate, formatDay } from '@/utils/clinicTime';
import { getReport } from '@/utils/moderatorApi';
import { formatMoney, formatMoneyShort } from '@/utils/money';
import { useLoad } from '@/utils/useLoad';
import { DailyChart } from '../components/DailyChart';
import { FilterTabs, ListArea } from '../components/ListTools';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const WaitingLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link
    to={to}
    className="focus-ring group flex items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-accent sm:px-5"
  >
    <span className="size-1.5 shrink-0 rounded-full bg-rating" aria-hidden />
    <span className="flex-1">{children}</span>
    <ChevronRight className="size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
  </Link>
);

const OverviewPage = () => {
  const [range, setRange] = useState('30');
  const load = useCallback(() => getReport(Number(range)), [range]);
  const { data: report, error, loading } = useLoad(load);
  const mostCommon = Math.max(1, ...(report?.appointments.byStatus.map(({ count }) => count) ?? []));

  return (
    <div className="space-y-6">
      <Toolbar actions={<FilterTabs label="Period" options={RANGES} value={range} onChange={setRange} />}>
        <p className="text-sm tabular-nums text-muted-foreground">
          {report && `${formatDay(report.from)} to ${formatDay(report.to)}`}
        </p>
      </Toolbar>

      <ListArea loading={loading} error={error} hasData={Boolean(report)} isEmpty={false} empty="">
        {report && (
          <div className="space-y-6">
            {(report.waiting.doctors > 0 || report.waiting.leaves > 0) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {report.waiting.doctors > 0 && (
                  <WaitingLink to="/moderator/approvals">
                    {plural(report.waiting.doctors, 'doctor')} waiting for approval
                  </WaitingLink>
                )}
                {report.waiting.leaves > 0 && (
                  <WaitingLink to="/moderator/leave">
                    {plural(report.waiting.leaves, 'leave request')} to review
                  </WaitingLink>
                )}
              </div>
            )}

            <StatsGrid className="grid-cols-2 xl:grid-cols-5">
              <StatsCard title="Active patients" value={report.people.patients} icon={<Users />} />
              <StatsCard title="Active doctors" value={report.people.doctors} icon={<Stethoscope />} />
              <StatsCard title="Appointments" value={report.appointments.total} icon={<Calendar />} />
              <StatsCard title="Payments" value={formatMoney(report.revenue.total)} icon={<IndianRupee />} />
              <StatsCard title="Unpaid, all time" value={formatMoney(report.unpaid.amount)} icon={<ReceiptIndianRupee />} />
            </StatsGrid>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <DailyChart
                title="Appointments per day"
                valueLabel="appointments"
                data={report.appointments.byDay}
                empty="No appointments in this period."
              />
              <DailyChart
                title="Payments received per day"
                valueLabel="received"
                data={report.revenue.byDay}
                format={formatMoney}
                formatAxis={formatMoneyShort}
                empty="No payments in this period."
              />
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 xl:grid-cols-3">
              <Card>
                <CardHeader><CardTitle>Appointments by status</CardTitle></CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm">
                    {report.appointments.byStatus.map(({ status, count }) => (
                      <li key={status} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-muted-foreground">{statusLabel(status)}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                          <span className="block h-full rounded-full bg-chart-1" style={{ width: `${(count / mostCommon) * 100}%` }} />
                        </span>
                        <span className="w-8 text-right tabular-nums">{count}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Busiest doctors</CardTitle></CardHeader>
                {report.topDoctors.length === 0 && (
                  <EmptyState icon={<Stethoscope />} title="No completed visits in this period." className="border-t" />
                )}
                {report.topDoctors.length > 0 && (
                  <ol className="divide-y border-t text-sm">
                    {report.topDoctors.map((doctor, index) => (
                      <li key={doctor.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                        <span className="w-4 tabular-nums text-subtle-foreground">{index + 1}.</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{doctor.name}</span>
                          <span className="block text-xs tabular-nums text-muted-foreground">
                            {doctor.rating.total > 0
                              ? `Rated ${doctor.rating.average.toFixed(1)} from ${plural(doctor.rating.total, 'review')}`
                              : 'No reviews yet'}
                          </span>
                        </span>
                        <span className="whitespace-nowrap tabular-nums">{plural(doctor.completed, 'visit')}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>

              <Card>
                <CardHeader><CardTitle>Latest reviews</CardTitle></CardHeader>
                <div className="divide-y border-t">
                  {report.reviews.length === 0 && (
                    <EmptyState icon={<Star />} title="No reviews in this period." />
                  )}
                  {report.reviews.map((review) => (
                    <article key={review.id} className="px-4 py-3 text-sm sm:px-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 font-medium">{review.patientName}, about {review.doctorName}</p>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{formatDate(review.date)}</span>
                      </div>
                      <StarRating rating={review.rating} className="mt-1 flex" />
                      {review.comment && <p className="mt-1 break-words text-muted-foreground">{review.comment}</p>}
                    </article>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </ListArea>
    </div>
  );
};

export default OverviewPage;
