/** Someone who receives care: an account holder or one of their family members. */
export interface Person {
  patientId: string;
  familyMemberId: string | null;
  name: string;
  relation: string | null;
  accountName: string;
  email?: string;
  phone: string | null;
  dateOfBirth: string | null;
  age: number | null;
  gender: string | null;
  bloodGroup: string | null;
  allergies: string | null;
}

export interface PatientOfDoctor extends Person {
  lastVisit: string | null;
}

/** One value that identifies a person in a <select>. */
export const personKey = ({ patientId, familyMemberId }: Pick<Person, 'patientId' | 'familyMemberId'>) =>
  `${patientId}:${familyMemberId ?? ''}`;

/** "Asha (Daughter of Ravi Kumar)" */
export const personLabel = (person: Pick<Person, 'name' | 'relation' | 'accountName'>) =>
  person.relation ? `${person.name} (${person.relation} of ${person.accountName})` : person.name;

export const initialsOf = (name: string) =>
  name.trim().split(/\s+/).map((word) => word[0]?.toUpperCase() ?? '').join('').slice(0, 2) || 'U';
