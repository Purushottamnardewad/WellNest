import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLoader } from '@/components/shared/PageLoader';
import { matches, SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SELECT_CLASS } from '@/components/ui/nativeSelect';
import { cn } from '@/lib/utils';
import { getDoctors } from '@/utils/api';
import { initialsOf } from '@/utils/people';
import { useLoad } from '@/utils/useLoad';
import { DoctorSummary } from '../components/DoctorSummary';

export default function DoctorsPage() {
  const navigate = useNavigate();
  const { data: doctors, error } = useLoad(getDoctors);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');

  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!doctors) return <PageLoader />;

  const specialties = [...new Set(doctors.flatMap((doctor) => doctor.specialty ?? []))].sort();
  const found = doctors.filter(
    (doctor) =>
      (!specialty || doctor.specialty === specialty) &&
      matches(search, doctor.name, doctor.specialty, doctor.qualifications, doctor.bio)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <SearchInput label="Search by name or specialty" value={search} onChange={setSearch} />
        <select aria-label="Specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className={cn(SELECT_CLASS, 'sm:w-56')}>
          <option value="">All specialties</option>
          {specialties.map((option) => <option key={option}>{option}</option>)}
        </select>
      </div>

      <p role="status" className="text-sm text-muted-foreground">
        {found.length === 0 ? 'No doctors match. Try a different search.' : `${found.length} ${found.length === 1 ? 'doctor' : 'doctors'}`}
      </p>

      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {found.map((doctor) => (
          <li key={doctor._id}>
            <Card className="flex h-full flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground">
                  {initialsOf(doctor.name)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">Dr. {doctor.name}</h2>
                  <p className="truncate text-sm text-muted-foreground">{doctor.specialty ?? 'General'}</p>
                </div>
              </div>
              <div className="flex-1"><DoctorSummary doctor={doctor} /></div>
              <Button
                aria-label={`Book an appointment with Dr. ${doctor.name}`}
                onClick={() => navigate('/patient/appointments', { state: { doctorId: doctor._id } })}
              >
                Book Appointment
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
