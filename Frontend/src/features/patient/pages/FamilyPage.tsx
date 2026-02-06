import { PatientLayout } from "../layouts/PatientLayout";
import { FamilyMemberCard } from "../components/FamilyMemberCard";

export default function FamilyPage() {
  return (
    <PatientLayout>
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Family Members</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FamilyMemberCard
            name="Anita Sharma"
            relation="Mother"
            age={58}
            healthStatus="monitoring"
            lastCheckup="Dec 2024"
          />
        </div>
      </div>
    </PatientLayout>
  );
}