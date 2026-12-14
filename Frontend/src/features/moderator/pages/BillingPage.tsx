import { useCallback } from 'react';
import { CheckCircle, ReceiptIndianRupee } from 'lucide-react';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/utils/clinicTime';
import { getBills } from '@/utils/moderatorApi';
import { formatMoney } from '@/utils/money';
import { useLoad } from '@/utils/useLoad';
import { FilterTabs, ListArea, Pager, SearchBox } from '../components/ListTools';
import { useFilters } from '../components/useFilters';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
];

const bills = (count: number) => `${count} ${count === 1 ? 'bill' : 'bills'}`;

const BillingPage = () => {
  const { filters, change, setPage } = useFilters({ status: '', search: '' });
  const load = useCallback(() => getBills(filters), [filters]);
  const { data, error, loading } = useLoad(load);

  return (
    <div className="space-y-6">
      {data && (
        <StatsGrid className="grid-cols-2">
          <StatsCard
            title={`Paid, ${bills(data.totals.paid.count)}`}
            value={formatMoney(data.totals.paid.amount)}
            icon={<CheckCircle className="h-5 w-5" />}
            variant="success"
          />
          <StatsCard
            title={`Unpaid, ${bills(data.totals.unpaid.count)}`}
            value={formatMoney(data.totals.unpaid.amount)}
            icon={<ReceiptIndianRupee className="h-5 w-5" />}
            variant="warning"
          />
        </StatsGrid>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs label="Status" options={STATUSES} value={filters.status} onChange={(status) => change({ status })} />
        <SearchBox placeholder="Name or full payment ID" onSearch={(search) => change({ search })} />
      </div>

      <Card>
        <ListArea loading={loading} error={error} hasData={Boolean(data)} isEmpty={data?.total === 0} empty="No bills match.">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Billed on</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((bill) => (
                <TableRow key={bill._id}>
                  <TableCell className="whitespace-nowrap">{formatDate(bill.createdAt)}</TableCell>
                  <TableCell className="font-medium">{bill.patientName}</TableCell>
                  <TableCell>{bill.doctorName}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatMoney(bill.totalAmount)}</TableCell>
                  <TableCell>
                    <StatusBadge status={bill.status} />
                    {bill.paidAt && <p className="mt-1 text-xs text-muted-foreground">{formatDate(bill.paidAt)}</p>}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{bill.paymentId || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ListArea>
        {data && <Pager page={filters.page} pages={data.pages} total={data.total} onChange={setPage} />}
      </Card>
    </div>
  );
};

export default BillingPage;
