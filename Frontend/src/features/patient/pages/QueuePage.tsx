import { PatientLayout } from "../layouts/PatientLayout";

export default function QueuePage() {
  return (
    <PatientLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Queue Status</h1>

        <div className="p-6 rounded-xl bg-card border shadow-card text-center">
          <p className="text-4xl font-bold text-primary">#3</p>
          <p className="text-muted-foreground mt-2">Estimated wait: 20 mins</p>
        </div>
      </div>
    </PatientLayout>
  );
}