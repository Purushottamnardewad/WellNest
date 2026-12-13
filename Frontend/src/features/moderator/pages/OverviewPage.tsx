import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CalendarX, ChevronRight, IndianRupee, ReceiptIndianRupee, ShieldCheck, Stethoscope, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StarRating } from '@/components/shared/StarRating';
import { StatsCard } from '@/components/shared/StatsCard';
import { statusLabel } from '@/components/shared/StatusBadge';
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

const WaitingLink = ({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) => (
  <Link
    to={to}
    className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/5 px-4 py-3 text-sm font-medium hover:bg-warning/10 transition-colors"
  >
    <span className="text-warning">{icon}</span>
    <span className="flex-1">{children}</span>
    <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
  </Link>
);

const OverviewPage = () => {
  const [range, setRange] = useState('30');
  const load = useCallback(() => getReport(Number(range)), [range]);
  const { data: report, error, loading } = useLoad(load);
  const mostCommon = Math.max(1, ...(report?.appointments.byStatus.map(({ count }) => count) ?? []));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {report && `${formatDay(report.from)} to ${formatDay(report.to)}`}
        </p>
        <FilterTabs label="Period" options={RANGES} value={range} onChange={setRange} />
      </div>

      <ListArea loading={loading} error={error} hasData={Boolean(report)} isEmpty={false} empty="">
        {report && (
          <div className="space-y-6">
            {(report.waiting.doctors > 0 || report.waiting.leaves > 0) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {report.waiting.doctors > 0 && (
                  <WaitingLink to="/moderator/approvals" icon={<ShieldCheck className="h-5 w-5" />}>
                    {plural(report.waiting.doctors, 'doctor')} waiting for approval
                  </WaitingLink>
                )}
                {report.waiting.leaves > 0 && (
                  <WaitingLink to="/moderator/leave" icon={<CalendarX className="h-5 w-5" />}>
                    {plural(report.waiting.leaves, 'leave request')} to review
                  </WaitingLink>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5 xl:max-2xl:[&_[data-icon]]:hidden">
              <StatsCard title="Active patients" value={report.people.patients} icon={<Users className="h-5 w-5" />} />
              <StatsCard title="Active doctors" value={report.people.doctors} icon={<Stethoscope className="h-5 w-5" />} />
              <StatsCard title="Appointments" value={report.appointments.total} icon={<Calendar className="h-5 w-5" />} />
              <StatsCard title="Payments" value={formatMoney(report.revenue.total)} icon={<IndianRupee className="h-5 w-5" />} />
              <StatsCard title="Unpaid, all time" value={formatMoney(report.unpaid.amount)} icon={<ReceiptIndianRupee className="h-5 w-5" />} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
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

            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3 items-start">
              <Card>
                <CardHeader><CardTitle className="text-base">Appointments by status</CardTitle></CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    {report.appointments.byStatus.map(({ status, count }) => (
                      <li key={status} className="flex items-center gap-3">
                        <span className="w-24 shrink-0 text-muted-foreground">{statusLabel(status)}</span>
                        <span className="h-2 flex-1 rounded-full bg-muted overflow-hidden" aria-hidden>
                          <span className="block h-full rounded-full bg-primary" style={{ width: `${(count / mostCommon) * 100}%` }} />
                        </span>
                        <span className="w-8 text-right tabular-nums">{count}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Busiest doctors</CardTitle></CardHeader>
                <CardContent>
                  {report.topDoctors.length === 0 && (
                    <p className="text-sm text-muted-foreground">No completed visits in this period.</p>
                  )}
                  <ol className="space-y-3 text-sm">
                    {report.topDoctors.map((doctor, index) => (
                      <li key={doctor.id} className="flex items-center gap-3">
                        <span className="w-5 text-muted-foreground">{index + 1}.</span>
                        <span className="flex-1 min-w-0">
                          <span className="block truncate font-medium">{doctor.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {doctor.rating.total > 0
                              ? `Rated ${doctor.rating.average.toFixed(1)} from ${plural(doctor.rating.total, 'review')}`
                              : 'No reviews yet'}
                          </span>
                        </span>
                        <span className="whitespace-nowrap">{plural(doctor.completed, 'visit')}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">Latest reviews</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {report.reviews.length === 0 && (
                    <p className="text-sm text-muted-foreground">No reviews in this period.</p>
                  )}
                  {report.reviews.map((review) => (
                    <article key={review.id} className="text-sm border-b border-border pb-4 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">{review.patientName}, about {review.doctorName}</p>
                        <span className="text-xs text-muted-foreground">{formatDate(review.date)}</span>
                      </div>
                      <StarRating rating={review.rating} />
                      {review.comment && <p className="mt-1 text-muted-foreground break-words">{review.comment}</p>}
                    </article>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </ListArea>
    </div>
  );
};

export default OverviewPage;
