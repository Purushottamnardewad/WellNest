import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { PatientLayout } from "../layouts/PatientLayout";
import {
  Plus,
  Phone,
  Mail,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Calendar,
  Shield,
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
    {
      id: 3,
      name: "Arjun Sharma",
      initials: "AS",
      relation: "Son",
      age: 12,
      healthStatus: "healthy" as const,
      bloodGroup: "A+",
      phone: "+91 98765 43212",
      email: undefined,
    },
    {
      id: 4,
      name: "Ramesh Sharma",
      initials: "RS",
      relation: "Father",
      age: 72,
      healthStatus: "attention" as const,
      bloodGroup: "B+",
      phone: "+91 98765 43213",
      email: "ramesh.sharma@email.com",
    },
  ];

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Family Members
            </h1>
            <p className="text-gray-500 mt-1">
              Manage and monitor your family's health
            </p>
          </div>

          <button
            onClick={() => setIsFamilyOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors"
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
              className="bg-white rounded-xl border shadow-sm p-6"
            >
              {/* HEADER */}
              <div className="flex items-start gap-4 mb-4">
                <div className="bg-teal-500 rounded-xl w-16 h-16 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">
                    {member.initials}
                  </span>
                </div>

                <div className="flex-1">
                  <div className="flex justify-between mb-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      {member.name}
                    </h3>
                    <MoreVertical className="h-5 w-5 text-gray-400" />
                  </div>

                  <p className="text-sm text-gray-600 mb-2">
                    {member.relation} • {member.age} years
                  </p>

                  <div className="flex gap-2">
                    <span
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium",
                        member.healthStatus === "healthy" &&
                          "bg-green-100 text-green-700",
                        member.healthStatus === "monitoring" &&
                          "bg-amber-100 text-amber-700",
                        member.healthStatus === "attention" &&
                          "bg-red-100 text-red-700"
                      )}
                    >
                      {member.healthStatus}
                    </span>

                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      Blood: {member.bloodGroup}
                    </span>
                  </div>
                </div>
              </div>

              {/* CONTACT */}
              <div className="space-y-2 mb-4 pb-4 border-b">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Phone className="h-4 w-4 text-gray-400" />
                  {member.phone}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Mail className="h-4 w-4 text-gray-400" />
                  {member.email || "-"}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => toggleRecords(member.id)}
                  className="flex-1 px-4 py-2 text-teal-600 bg-teal-50 rounded-lg text-sm font-medium hover:bg-teal-100"
                >
                  {selectedMemberId === member.id
                    ? "Hide Records"
                    : "View Records"}
                </button>

                {/* 🔥 REDIRECT WITH PREFILL DATA */}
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
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50"
                >
                  Book Appointment
                </button>
              </div>

              {/* EXPANDED RECORD CARD */}
              {selectedMemberId === member.id && (
                <div className="mt-6 p-5 rounded-xl border bg-slate-50">
                  <h4 className="text-sm font-semibold mb-4">
                    Patient Records (Editable)
                  </h4>

                  <div className="grid grid-cols-2 gap-4">
                    <input defaultValue={member.name} className="px-3 py-2 border rounded-lg text-sm" />
                    <input defaultValue={member.relation} className="px-3 py-2 border rounded-lg text-sm" />
                    <input defaultValue={member.phone} className="px-3 py-2 border rounded-lg text-sm" />
                    <input defaultValue={member.bloodGroup} className="px-3 py-2 border rounded-lg text-sm" />
                  </div>

                  <div className="flex justify-end gap-3 mt-4">
                    <button className="px-4 py-2 text-sm border rounded-lg">
                      Cancel
                    </button>
                    <button className="px-4 py-2 text-sm bg-teal-500 text-white rounded-lg">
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
            className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 relative mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <AddFamilyMemberForm onClose={() => setIsFamilyOpen(false)} />
          </div>
        </div>
      )}
    </PatientLayout>
  );
}