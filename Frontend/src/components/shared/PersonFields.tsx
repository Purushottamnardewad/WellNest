import { useId } from 'react';
import type { ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NativeSelect } from '@/components/ui/native-select';
import { clinicDay } from '@/utils/clinicTime';
import type { PersonDetails } from '@/utils/personDetails';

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
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Full name</Label>
        <Input id={`${id}-name`} name="name" value={value.name} onChange={set('name')} minLength={2} maxLength={80} required />
      </div>

      {children}

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-phone`}>Phone</Label>
        <Input id={`${id}-phone`} name="phone" type="tel" value={value.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
      </div>

      <div className="space-y-1.5">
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

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-gender`}>Gender</Label>
        <NativeSelect id={`${id}-gender`} name="gender" value={value.gender} onChange={set('gender')}>
          <option value="">Not set</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </NativeSelect>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${id}-blood`}>Blood group</Label>
        <NativeSelect id={`${id}-blood`} name="bloodGroup" value={value.bloodGroup} onChange={set('bloodGroup')}>
          <option value="">Not known</option>
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => (
            <option key={group}>{group}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-1.5 sm:col-span-2">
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
