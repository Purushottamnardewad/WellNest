import { useId } from 'react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { clinicDay } from '@/utils/clinicTime';

export interface PersonDetails {
  name: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  allergies: string;
}

export const EMPTY_PERSON: PersonDetails = {
  name: '', phone: '', dateOfBirth: '', gender: '', bloodGroup: '', allergies: '',
};

/** Fills the form from saved details, where missing values are null. */
export const toPersonDetails = (saved: { [K in keyof PersonDetails]?: string | null }): PersonDetails => ({
  name: saved.name ?? '',
  phone: saved.phone ?? '',
  dateOfBirth: saved.dateOfBirth ?? '',
  gender: saved.gender ?? '',
  bloodGroup: saved.bloodGroup ?? '',
  allergies: saved.allergies ?? '',
});

const SELECT_CLASS =
  'h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

interface PersonFieldsProps {
  value: PersonDetails;
  onChange: (value: PersonDetails) => void;
  /** Extra fields, shown right after the name. */
  children?: ReactNode;
}

/** Details we keep for every patient, whether account holder or family member. */
export function PersonFields({ value, onChange, children }: PersonFieldsProps) {
  const id = useId();
  const set = (field: keyof PersonDetails) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => onChange({ ...value, [field]: e.target.value });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1">
        <Label htmlFor={`${id}-name`}>Full name</Label>
        <Input id={`${id}-name`} name="name" value={value.name} onChange={set('name')} minLength={2} maxLength={80} required />
      </div>

      {children}

      <div className="space-y-1">
        <Label htmlFor={`${id}-phone`}>Phone</Label>
        <Input id={`${id}-phone`} name="phone" type="tel" value={value.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
      </div>

      <div className="space-y-1">
        <Label htmlFor={`${id}-dob`}>Date of birth</Label>
        <Input
          id={`${id}-dob`}
          name="dateOfBirth"
          type="date"
          min="1900-01-01"
          max={clinicDay()}
          value={value.dateOfBirth}
          onChange={set('dateOfBirth')}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor={`${id}-gender`}>Gender</Label>
        <select id={`${id}-gender`} name="gender" value={value.gender} onChange={set('gender')} className={SELECT_CLASS}>
          <option value="">Not set</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </div>

      <div className="space-y-1">
        <Label htmlFor={`${id}-blood`}>Blood group</Label>
        <select id={`${id}-blood`} name="bloodGroup" value={value.bloodGroup} onChange={set('bloodGroup')} className={SELECT_CLASS}>
          <option value="">Not known</option>
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
            <option key={group}>{group}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${id}-allergies`}>Allergies</Label>
        <Textarea
          id={`${id}-allergies`}
          name="allergies"
          value={value.allergies}
          onChange={set('allergies')}
          maxLength={500}
          placeholder="Medicines, food or anything else a doctor should know"
        />
      </div>
    </div>
  );
}

export { SELECT_CLASS };
