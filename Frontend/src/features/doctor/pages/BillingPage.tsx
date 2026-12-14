import { useEffect, useMemo, useState } from 'react';
import { ReceiptIndianRupee } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Toolbar } from '@/components/shared/Toolbar';
import { createBill, getBills, getPatients, getProfile } from '@/utils/api';
import { personKey, personLabel } from '@/utils/people';
import type { PatientOfDoctor } from '@/utils/people';
import { formatDateTime } from '@/utils/clinicTime';
import { formatMoney } from '@/utils/money';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import InvoiceViewer from '@/components/shared/InvoiceViewer';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';

interface BillItem {
  id: string;
  name: string;
  price: number;
}

interface Bill {
  id: string;
  _id?: string;
  patientId?: string;
  doctorId?: string;
  patientName?: string;
  doctorName?: string;
  visitingCharges?: number;
  items?: BillItem[];
  totalAmount?: number;
  amount?: number;
  patient?: { name: string };
  billedAt?: string;
  status: string;
}

const BillingPage = () => {
  const { user } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [patientOptions, setPatientOptions] = useState<PatientOfDoctor[]>([]);
  const [consultationFee, setConsultationFee] = useState(0);
  const [doctorName, setDoctorName] = useState('');
  const [visitingCharges, setVisitingCharges] = useState(0);
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const shown = bills.filter((bill) => matches(search, bill.patientName));
  const [items, setItems] = useState<BillItem[]>([
    { id: 'item-1', name: '', price: 0 },
  ]);

  useEffect(() => {
    const fetchBills = async () => {
      setLoading(true);
      const data = await getBills();
      setBills(data ?? []);
      setLoading(false);
    };
    fetchBills();
  }, []);

  useEffect(() => {
    const fetchPatientsForBilling = async () => {
      try {
        const [patients, profile] = await Promise.all([getPatients(), getProfile()]);
        setPatientOptions(patients);
        setConsultationFee(profile.consultationFee ?? 0);
        setVisitingCharges(profile.consultationFee ?? 0);
      } catch (error) {
        console.error('Failed to load patient options for billing', error);
      }
    };

    fetchPatientsForBilling();
  }, []);

  useEffect(() => {
    if (user?.name) {
      setDoctorName(user.name);
      return;
    }

    const storedUser = localStorage.getItem('wellnest.user');
    if (!storedUser) {
      return;
    }

    try {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser?.name) {
        setDoctorName(parsedUser.name);
      }
    } catch {
      setDoctorName('');
    }
  }, [user]);

  const totalAmount = useMemo(() => {
    return (
      visitingCharges +
      items.reduce((sum, item) => sum + Number(item.price || 0), 0)
    );
  }, [items, visitingCharges]);

  const resetForm = () => {
    setSelectedKey('');
    setVisitingCharges(consultationFee);
    setNotes('');
    setItems([{ id: 'item-1', name: '', price: 0 }]);
  };

  const handleAddItem = () => {
    setItems((current) => [
      ...current,
      { id: `item-${current.length + 1}-${Date.now()}`, name: '', price: 0 },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const handleItemChange = (
    id: string,
    field: 'name' | 'price',
    value: string
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: field === 'price' ? Number(value) : value,
            }
          : item
      )
    );
  };

  const handleCreateBill = async () => {
    const patient = patientOptions.find((option) => personKey(option) === selectedKey);
    if (!patient) {
      toast.error('Please select a patient');
      return;
    }

    const payload = {
      patientId: patient.patientId,
      familyMemberId: patient.familyMemberId,
      visitingCharges,
      // Leave out rows the doctor never filled in
      items: items.filter((item) => item.name.trim() || item.price),
      notes,
    };

    try {
      const created = await createBill(payload);
      setBills((current) => [created, ...current]);
      setIsDialogOpen(false);
      resetForm();
      toast.success('Bill created');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create bill');
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  return (
    <>
      <div className="space-y-8">
        <Toolbar
          actions={
            <Button className="w-full sm:w-auto" onClick={() => setIsDialogOpen(true)}>New Bill</Button>
          }
        >
          <SearchInput label="Search by patient" value={search} onChange={setSearch} />
        </Toolbar>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent aria-describedby={undefined} className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Create New Bill</DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="patientName">Patient Name</Label>
                  <NativeSelect
                    id="patientName"
                    value={selectedKey}
                    onChange={(event) => setSelectedKey(event.target.value)}
                  >
                    <option value="">Select patient</option>
                    {patientOptions.map((patient) => (
                      <option key={personKey(patient)} value={personKey(patient)}>
                        {personLabel(patient)}
                      </option>
                    ))}
                  </NativeSelect>
                  {patientOptions.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Patients appear here once you approve their appointment.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="doctorName">Doctor Name</Label>
                  <Input
                    id="doctorName"
                    value={doctorName}
                    readOnly
                    placeholder="Doctor name"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="visitingCharges">Visiting Charges</Label>
                  <Input
                    id="visitingCharges"
                    type="number"
                    value={visitingCharges}
                    onChange={(event) => setVisitingCharges(Number(event.target.value))}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional notes"
                  />
                </div>
              </div>

              <div className="border-t pt-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Medicines / Injections</p>
                    <p className="text-xs text-muted-foreground">
                      Add items and prices for the bill.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" type="button" onClick={handleAddItem}>
                    Add Item
                  </Button>
                </div>

                <div className="mt-4 space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-3 border-t pt-4 first:border-t-0 first:pt-0 sm:grid-cols-[1.8fr_1fr_auto] sm:border-t-0 sm:pt-0"
                    >
                      <div className="col-span-2 space-y-1.5 sm:col-span-1">
                        <Label htmlFor={`itemName-${item.id}`}>Item Name</Label>
                        <Input
                          id={`itemName-${item.id}`}
                          value={item.name}
                          onChange={(event) => handleItemChange(item.id, 'name', event.target.value)}
                          placeholder="Medicine or injection"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`itemPrice-${item.id}`}>Price</Label>
                        <Input
                          id={`itemPrice-${item.id}`}
                          type="number"
                          value={item.price}
                          onChange={(event) => handleItemChange(item.id, 'price', event.target.value)}
                          placeholder="0"
                          className="tabular-nums"
                        />
                      </div>

                      <div className="flex items-end justify-end">
                        <Button
                          variant="ghost"
                          type="button"
                          className="hover:text-destructive"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-3 border-t pt-4">
                <p className="text-sm font-medium">Total Amount</p>
                <p className="text-lg font-semibold tabular-nums">{formatMoney(totalAmount)}</p>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleCreateBill}>
                Create Bill
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
          <DialogContent aria-describedby={undefined} className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
            </DialogHeader>

            {selectedBill ? <InvoiceViewer bill={selectedBill} /> : null}

            <DialogFooter>
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsInvoiceDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <section>
          <SectionHeader title="Invoices" />
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date / Time</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {shown.map((bill) => {
                  const displayAmount = bill.totalAmount ?? bill.amount ?? 0;
                  const displayPatient = bill.patientName ?? bill.patient?.name ?? 'Unknown';

                  return (
                    <TableRow key={bill.id || bill._id}>
                      <TableCell className="font-medium">{displayPatient}</TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{formatDateTime(bill.billedAt)}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">{formatMoney(displayAmount)}</TableCell>
                      <TableCell>
                        <StatusBadge status={(bill.status || '').toLowerCase()} />
                      </TableCell>
                      <TableCell className="py-1.5 pr-1.5 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          onClick={() => {
                            setSelectedBill(bill);
                            setIsInvoiceDialogOpen(true);
                          }}
                        >
                          View<span className="sr-only"> invoice for {displayPatient}</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {shown.length === 0 && (
              <EmptyState icon={<ReceiptIndianRupee />} title={bills.length === 0 ? 'No bills yet.' : 'No bills match.'} />
            )}
          </Card>
        </section>
      </div>
    </>
  );
};

export default BillingPage;