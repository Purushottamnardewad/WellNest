import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { getBills } from '@/utils/api';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const BillingPage = () => {
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBills = async () => {
      setLoading(true);
      const data = await getBills();
      setBills(data);
      setLoading(false);
    };
    fetchBills();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="p-6 bg-background text-foreground min-h-screen">

        <Card className="bg-card text-card-foreground border-border">

          <CardHeader>
            <CardTitle>Billing & Invoices</CardTitle>
            <CardDescription>
              View and manage patient invoices.
            </CardDescription>
          </CardHeader>

          <CardContent>

            <Table>

              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {bills.map((bill) => (
                  <TableRow key={bill.id} className="hover:bg-muted">

                    <TableCell className="font-medium">
                      {bill.id.toUpperCase()}
                    </TableCell>

                    <TableCell>
                      {bill.patient.name}
                    </TableCell>

                    <TableCell>
                      {bill.date}
                    </TableCell>

                    <TableCell>
                      ${bill.amount.toFixed(2)}
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant={bill.status === 'Paid' ? 'default' : 'destructive'}
                      >
                        {bill.status}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <Button variant="outline" size="sm">
                        View Invoice
                      </Button>
                    </TableCell>

                  </TableRow>
                ))}
              </TableBody>

            </Table>

          </CardContent>

        </Card>

      </div>
    </PageTransition>
  );
};

export default BillingPage;