import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { createBill, getBills, API_BASE } from '@/utils/api';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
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
  date: string;
  status: string;
}

interface PatientOption {
  id: string;
  name: string;
}

const BillingPage = () => {
  const { user } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [patientName, setPatientName] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientOptions, setPatientOptions] = useState<PatientOption[]>([]);
  const [doctorName, setDoctorName] = useState('');
  const [visitingCharges, setVisitingCharges] = useState(0);
  const [notes, setNotes] = useState('');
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
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const response = await fetch(`${API_BASE}/doctor/appointments`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) return;

        const payload = await response.json();
        const appointments = payload?.data ?? [];

        const uniquePatientsMap = new Map<string, PatientOption>();

        appointments.forEach((appointment: any) => {
          const patientIdObj = appointment?.patientId;
          const actualPatientId = typeof patientIdObj === 'object' && patientIdObj !== null ? patientIdObj._id : patientIdObj;
          const patientLabel = appointment?.bookedForName || appointment?.patientId?.name || appointment?.patient?.name || 'Patient';
          if (!actualPatientId) return;

          uniquePatientsMap.set(String(actualPatientId), {
            id: String(actualPatientId),
            name: patientLabel,
          });
        });

        setPatientOptions(Array.from(uniquePatientsMap.values()));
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

    const storedUser = localStorage.getItem('user');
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
    setPatientName('');
    setSelectedPatientId('');
    setVisitingCharges(0);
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
    if (!selectedPatientId) {
      alert('Please select a patient');
      return;
    }

    const payload = {
      patientId: selectedPatientId,
      patientName,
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
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 bg-background text-foreground min-h-screen">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Billing & Invoices</h1>
            <p className="text-sm text-muted-foreground">
              View and manage patient invoices.
            </p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>New Bill</Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl overflow-y-auto bg-card text-card-foreground">
            <DialogHeader>
              <DialogTitle>Create New Bill</DialogTitle>
            </DialogHeader>

            <div className="grid gap-6 py-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="patientName">Patient Name</Label>
                  <select
                    id="patientName"
                    value={selectedPatientId}
                    onChange={(event) => {
                      const patientId = event.target.value;
                      setSelectedPatientId(patientId);
                      const selectedPatient = patientOptions.find((patient) => patient.id === patientId);
                      setPatientName(selectedPatient?.name ?? '');
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Select patient</option>
                    {patientOptions.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="doctorName">Doctor Name</Label>
                  <Input
                    id="doctorName"
                    value={doctorName}
                    readOnly
                    placeholder="Doctor name"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="visitingCharges">Visiting Charges</Label>
                  <Input
                    id="visitingCharges"
                    type="number"
                    value={visitingCharges}
                    onChange={(event) => setVisitingCharges(Number(event.target.value))}
                    placeholder="0"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional notes"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted p-4">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">Medicines / Injections</p>
                    <p className="text-xs text-muted-foreground">
                      Add items and prices for the bill.
                    </p>
                  </div>
                  <Button variant="outline" type="button" onClick={handleAddItem}>
                    Add Item
                  </Button>
                </div>

                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-4 rounded-md border border-border bg-background p-4 sm:grid-cols-[1.8fr_1fr_auto]"
                    >
                      <div className="grid gap-2">
                        <Label htmlFor={`itemName-${item.id}`}>Item Name</Label>
                        <Input
                          id={`itemName-${item.id}`}
                          value={item.name}
                          onChange={(event) => handleItemChange(item.id, 'name', event.target.value)}
                          placeholder="Medicine or injection"
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor={`itemPrice-${item.id}`}>Price</Label>
                        <Input
                          id={`itemPrice-${item.id}`}
                          type="number"
                          value={item.price}
                          onChange={(event) => handleItemChange(item.id, 'price', event.target.value)}
                          placeholder="0"
                        />
                      </div>

                      <div className="flex items-end justify-end">
                        <Button
                          variant="destructive"
                          size="sm"
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium">Total Amount</p>
                    <p className="text-2xl font-semibold">₹{totalAmount.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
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
          <DialogContent className="max-w-3xl overflow-y-auto bg-card text-card-foreground">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
            </DialogHeader>

            {selectedBill ? <InvoiceViewer bill={selectedBill} /> : null}

            <DialogFooter className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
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

        <Card className="bg-card text-card-foreground border-border">
          <CardHeader>
            <CardTitle>Invoice List</CardTitle>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date / Time</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {bills.map((bill) => {
                  const displayAmount = bill.totalAmount ?? bill.amount ?? 0;
                  const displayPatient = bill.patientName ?? bill.patient?.name ?? 'Unknown';

                  return (
                    <TableRow key={bill.id || bill._id} className="hover:bg-muted">
                      <TableCell className="font-medium">{(bill.id || bill._id || '').toString().toUpperCase()}</TableCell>
                      <TableCell>{displayPatient}</TableCell>
                      <TableCell>{new Date(bill.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                      <TableCell>₹{displayAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={(bill.status || '').toLowerCase() === 'paid' ? 'default' : 'destructive'}>
                          {bill.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={() => {
                            setSelectedBill(bill);
                            setIsInvoiceDialogOpen(true);
                          }}
                        >
                          View Invoice
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default BillingPage;