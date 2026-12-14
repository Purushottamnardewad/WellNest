import { useState } from 'react';
import { CheckCircle, CircleAlert, Clock, CreditCard, FileText, ReceiptIndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import InvoiceViewer from '@/components/shared/InvoiceViewer';
import { PageLoader } from '@/components/shared/PageLoader';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { getPatientBills } from '@/utils/api';
import type { PatientBill } from '@/utils/api';
import { formatDate } from '@/utils/clinicTime';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/money';
import { payBill } from '@/utils/razorpay';
import { useLoad } from '@/utils/useLoad';

const sum = (bills: PatientBill[]) => bills.reduce((total, bill) => total + bill.amount, 0);

export default function BillsPage() {
  const { user } = useAuth();
  const { data: bills, error, reload } = useLoad(getPatientBills);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<PatientBill | null>(null);

  const handlePay = async (bill: PatientBill) => {
    // Our dialog would keep the keyboard and clicks away from Razorpay's window
    setSelected(null);
    setPayingId(bill.id);
    try {
      if (await payBill(bill, user?.email)) toast.success('Payment successful');
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setPayingId(null);
  };

  if (error && !bills) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!bills) return <PageLoader />;

  const unpaid = bills.filter((bill) => bill.status !== 'paid');
  const paid = bills.filter((bill) => bill.status === 'paid');

  return (
    <div className="space-y-8">
      <StatsGrid className="grid-cols-2 sm:grid-cols-3">
        <StatsCard title="To pay" value={formatMoney(sum(unpaid))} icon={<ReceiptIndianRupee />} />
        <StatsCard title="Unpaid bills" value={unpaid.length} icon={<Clock />} />
        <StatsCard title="Paid so far" value={formatMoney(sum(paid))} icon={<CheckCircle />} />
      </StatsGrid>

      <section>
        <SectionHeader title="Your bills" />
        <Card>
          {bills.length === 0 && <EmptyState icon={<ReceiptIndianRupee />} title="No bills yet." />}
          <ul className="divide-y">
            {bills.map((bill) => (
              <li key={bill.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-medium">{bill.doctorName}, for {bill.patientName}</h3>
                  <p className="text-xs tabular-nums text-muted-foreground">{formatDate(bill.date)}</p>
                </div>
                <p className="shrink-0 text-right text-sm font-semibold tabular-nums sm:order-2 sm:w-20">{formatMoney(bill.amount)}</p>
                {/* A second line on phones, part of the same line from there */}
                <div className="flex w-full items-center justify-between gap-2 sm:contents">
                  <div className="sm:order-1">
                    <StatusBadge status={bill.status === 'paid' ? 'paid' : 'unpaid'} />
                  </div>
                  <div className="-mr-3 flex justify-end gap-2 sm:order-3 sm:mr-0 sm:w-44">
                    {bill.status !== 'paid' && (
                      <Button size="sm" disabled={payingId !== null} onClick={() => handlePay(bill)}>
                        <CreditCard aria-hidden /> {payingId === bill.id ? 'Paying...' : 'Pay'}
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" aria-label={`Invoice from ${bill.doctorName}, ${formatDate(bill.date)}`} onClick={() => setSelected(bill)}>
                      <FileText aria-hidden /> Invoice
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent aria-describedby={undefined} className="max-w-3xl">
            <DialogHeader><DialogTitle>Invoice</DialogTitle></DialogHeader>
            <InvoiceViewer bill={selected} onPay={() => handlePay(selected)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
