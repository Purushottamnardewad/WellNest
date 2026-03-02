import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PatientLayout } from "../layouts/PatientLayout";
import {
  Plus,
  Phone,
  Mail,
  MoreVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AddFamilyMemberForm } from "../components/AddFamilyMemberForm";

export default function FamilyPage() {
  const navigate = useNavigate();
  const [isFamilyOpen, setIsFamilyOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

  const toggleRecords = (id: number) => {
    setSelectedMemberId((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsFamilyOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isFamilyOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isFamilyOpen]);

  const familyMembers = [
    {
      id: 1,
      name: "Sunita Sharma",
      initials: "SS",
      relation: "Spouse",
      age: 42,
      healthStatus: "healthy" as const,
      bloodGroup: "A+",
      phone: "+91 98765 43210",
      email: "sunita.sharma@email.com",
    },
    {
      id: 2,
      name: "Ananya Sharma",
      initials: "AS",
      relation: "Daughter",
      age: 16,
      healthStatus: "monitoring" as const,
      bloodGroup: "O+",
      phone: "+91 98765 43211",
      email: "ananya.sharma@email.com",
    },
  ];

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Family Members
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage and monitor your family's health
            </p>
          </div>

          <button
            onClick={() => setIsFamilyOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" />
            Add Family Member
          </button>
        </div>

        {/* GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {familyMembers.map((member) => (
            <div
              key={member.id}
              className="bg-card text-card-foreground rounded-xl border border-border shadow-sm p-6"
            >
              {/* HEADER */}
              <div className="flex items-start gap-4 mb-4">
                <div className="bg-primary rounded-xl w-16 h-16 flex items-center justify-center">
                  <span className="text-primary-foreground font-bold text-lg">
                    {member.initials}
                  </span>
                </div>

                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <h3 className="text-lg font-bold text-foreground">
                      {member.name}
                    </h3>
                    <MoreVertical className="h-5 w-5 text-muted-foreground" />
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">
                    {member.relation} • {member.age} years
                  </p>

                  <div className="flex gap-2">
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium",
                        member.healthStatus === "healthy" &&
                          "bg-success/10 text-success",
                        member.healthStatus === "monitoring" &&
                          "bg-warning/10 text-warning"
                      )}
                    >
                      {member.healthStatus}
                    </span>

                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-accent text-accent-foreground">
                      Blood: {member.bloodGroup}
                    </span>
                  </div>
                </div>
              </div>

              {/* CONTACT */}
              <div className="space-y-2 mb-4 pb-4 border-b border-border">
                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  {member.phone}
                </div>

                <div className="flex items-center gap-2 text-sm text-foreground">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {member.email || "-"}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex gap-3 pt-4 border-t border-border">
                <button
                  onClick={() => toggleRecords(member.id)}
                  className="flex-1 px-4 py-2 text-primary bg-primary/10 rounded-lg text-sm font-medium hover:bg-primary/20"
                >
                  {selectedMemberId === member.id
                    ? "Hide Records"
                    : "View Records"}
                </button>

                <button
                  onClick={() =>
                    navigate("/patient/appointments", {
                      state: {
                        openBooking: true,
                        prefillPatient: member.name,
                        relation: member.relation,
                      },
                    })
                  }
                  className="flex-1 px-4 py-2 text-foreground border border-border rounded-lg text-sm font-medium hover:bg-muted"
                >
                  Book Appointment
                </button>
              </div>

              {/* EXPANDED RECORD CARD */}
              {selectedMemberId === member.id && (
                <div className="mt-6 p-5 rounded-xl bg-muted/40 border border-border">
                  <h4 className="text-sm font-semibold text-foreground mb-4">
                    Patient Records (Editable)
                  </h4>

                  <div className="grid grid-cols-2 gap-4">
                    <input
                      defaultValue={member.name}
                      className="px-3 py-2 border border-border bg-background text-foreground rounded-lg text-sm"
                    />
                    <input
                      defaultValue={member.relation}
                      className="px-3 py-2 border border-border bg-background text-foreground rounded-lg text-sm"
                    />
                    <input
                      defaultValue={member.phone}
                      className="px-3 py-2 border border-border bg-background text-foreground rounded-lg text-sm"
                    />
                    <input
                      defaultValue={member.bloodGroup}
                      className="px-3 py-2 border border-border bg-background text-foreground rounded-lg text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3 mt-4">
                    <button className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">
                      Cancel
                    </button>
                    <button className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:opacity-90">
                      Save Changes
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ADD FAMILY MODAL */}
      {isFamilyOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          onClick={() => setIsFamilyOpen(false)}
        >
          <div
            className="bg-card text-card-foreground rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4 border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <AddFamilyMemberForm onClose={() => setIsFamilyOpen(false)} />
          </div>
        </div>
      )}
    </PatientLayout>
  );
}