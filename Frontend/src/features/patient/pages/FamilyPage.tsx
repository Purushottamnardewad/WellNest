import { useState, useEffect } from "react";
import { PatientLayout } from "../layouts/PatientLayout";
import { Plus, Phone, Mail, CheckCircle2, AlertCircle, MoreVertical, Calendar, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { AddFamilyMemberForm } from "../components/AddFamilyMemberForm";

export default function FamilyPage() {
  const [isFamilyOpen, setIsFamilyOpen] = useState(false);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFamilyOpen(false);
      }
    };

    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  // Handle body scroll lock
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
      allergies: ["Penicillin"],
      conditions: [],
      lastCheckup: "December 15, 2024",
      nextAppointment: "January 10, 2025",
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
      allergies: ["Peanuts", "Shellfish"],
      conditions: ["Asthma"],
      lastCheckup: "November 28, 2024",
      nextAppointment: undefined,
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
      allergies: [],
      conditions: [],
      lastCheckup: undefined,
      nextAppointment: undefined,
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
      allergies: [],
      conditions: [],
      lastCheckup: undefined,
      nextAppointment: undefined,
    },
  ];

  return (
    <PatientLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Family Members</h1>
            <p className="text-gray-500 mt-1">Manage and monitor your family's health</p>
          </div>
          <button 
            onClick={() => setIsFamilyOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-teal-500 text-white rounded-lg text-sm font-medium hover:bg-teal-600 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Family Member
          </button>
        </div>

        {/* Family Members Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {familyMembers.map((member) => (
            <div
              key={member.id}
              className="bg-white rounded-xl border shadow-sm p-6"
            >
              {/* Header */}
              <div className="flex items-start gap-4 mb-4">
                {/* Avatar */}
                <div className="bg-teal-500 rounded-xl w-16 h-16 flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">
                    {member.initials}
                  </span>
                </div>

                {/* Name & Status */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900">
                      {member.name}
                    </h3>
                    <button className="p-1 text-gray-400 hover:text-gray-600">
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    {member.relation} • {member.age} years
                  </p>

                  {/* Health Status & Blood */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium",
                        member.healthStatus === "healthy" &&
                          "bg-green-100 text-green-700",
                        member.healthStatus === "monitoring" &&
                          "bg-amber-100 text-amber-700",
                        member.healthStatus === "attention" &&
                          "bg-red-100 text-red-700"
                      )}
                    >
                      {member.healthStatus === "healthy" && (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Healthy
                        </>
                      )}
                      {member.healthStatus === "monitoring" && (
                        <>
                          <Shield className="w-3 h-3" />
                          Monitoring
                        </>
                      )}
                      {member.healthStatus === "attention" && (
                        <>
                          <AlertCircle className="w-3 h-3" />
                          Needs Attention
                        </>
                      )}
                    </span>
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      Blood: {member.bloodGroup}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="space-y-2 mb-4 pb-4 border-b">
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Phone className="h-4 w-4 text-gray-400" />
                  <span>{member.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span>{member.email || "-"}</span>
                </div>
              </div>

              {/* Allergies & Conditions */}
              {(member.allergies.length > 0 || member.conditions.length > 0) && (
                <div className="mb-4 space-y-2">
                  {member.allergies.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Allergies</p>
                      <div className="flex flex-wrap gap-2">
                        {member.allergies.map((allergy, idx) => (
                          <span
                            key={idx}
                            className="inline-block px-2 py-1 rounded text-xs font-medium bg-red-50 text-red-700"
                          >
                            {allergy}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {member.conditions.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Conditions</p>
                      <div className="flex flex-wrap gap-2">
                        {member.conditions.map((condition, idx) => (
                          <span
                            key={idx}
                            className="inline-block px-2 py-1 rounded text-xs font-medium bg-amber-50 text-amber-700"
                          >
                            {condition}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Checkup Info */}
              {(member.lastCheckup || member.nextAppointment) && (
                <div className="mb-4 space-y-2">
                  {member.lastCheckup && (
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Shield className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">Last Checkup</span>
                      <span className="font-medium">{member.lastCheckup}</span>
                    </div>
                  )}
                  {member.nextAppointment && (
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">Next Appointment</span>
                      <span className="font-medium">{member.nextAppointment}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t">
                <button className="flex-1 px-4 py-2 text-teal-600 bg-teal-50 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors">
                  View Records
                </button>
                <button className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                  Book Appointment
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Family Member Modal */}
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