import { PatientLayout } from "../layouts/PatientLayout";

export default function BillsPage() {
  return (
    <PatientLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Bills & Payments</h1>

        <div className="p-4 rounded-xl bg-card border shadow-card">
          <p className="font-medium">Invoice #INV-001</p>
          <p className="text-muted-foreground">Amount: ₹2500</p>
        </div>
      </div>
    </PatientLayout>
  );
}