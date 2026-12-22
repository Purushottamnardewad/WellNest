import { useState } from 'react';
import { CircleAlert, Stethoscope } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/shared/Avatar';
import { Callout } from '@/components/shared/Callout';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { SearchInput } from '@/components/shared/SearchInput';
import { matches } from '@/utils/search';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { getDoctors } from '@/utils/api';
import { useLoad } from '@/utils/useLoad';
import { DoctorSummary } from '../components/DoctorSummary';

export default function DoctorsPage() {
  const navigate = useNavigate();
  const { data: doctors, error } = useLoad(getDoctors);
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('');

  if (error) return <Callout tone="danger" role="alert" icon={<CircleAlert />}>{error}</Callout>;
  if (!doctors) return <PageLoader />;

  const specialties = [...new Set(doctors.flatMap((doctor) => doctor.specialty ?? []))].sort();
  const found = doctors.filter(
    (doctor) =>
      (!specialty || doctor.specialty === specialty) &&
      matches(search, doctor.name, doctor.specialty, doctor.qualifications, doctor.bio)
  );

  return (
    <div className="space-y-6">
      <Toolbar>
        <SearchInput label="Search by name or specialty" value={search} onChange={setSearch} />
        <NativeSelect aria-label="Specialty" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="sm:w-56">
          <option value="">All specialties</option>
          {specialties.map((option) => <option key={option}>{option}</option>)}
        </NativeSelect>
      </Toolbar>

      <div role="status">
        {found.length === 0 ? (
          <Card><EmptyState icon={<Stethoscope />} title="No doctors match." description="Try a different search." /></Card>
        ) : (
          <p className="text-sm tabular-nums text-muted-foreground">{`${found.length} ${found.length === 1 ? 'doctor' : 'doctors'}`}</p>
        )}
      </div>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {found.map((doctor) => (
          <li key={doctor._id}>
            <Card className="flex h-full flex-col gap-4 p-4 transition-colors duration-150 hover:border-input sm:p-5">
              <div className="flex items-center gap-3">
                <Avatar name={doctor.name} />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold">Dr. {doctor.name}</h2>
                  <p className="truncate text-sm text-muted-foreground">{doctor.specialty ?? 'General'}</p>
                </div>
              </div>
              <div className="flex-1"><DoctorSummary doctor={doctor} /></div>
              <Button
                variant="outline"
                className="w-full"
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
