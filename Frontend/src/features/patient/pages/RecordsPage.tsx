import { useEffect, useState } from 'react';
import { RecordsView } from '@/components/shared/RecordsView';
import { SELECT_CLASS } from '@/components/ui/nativeSelect';
import { useAuth } from '@/context/AuthContext';
import { getFamily } from '@/utils/api';
import type { FamilyMember } from '@/utils/api';
import { useSearchParams } from 'react-router-dom';

export default function RecordsPage() {
  const { user } = useAuth();
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [params, setParams] = useSearchParams();
  const memberId = params.get('member');

  useEffect(() => {
    getFamily().then(setFamily).catch(() => setFamily([]));
  }, []);

  if (!user) return null;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-muted-foreground">Visits, prescriptions and documents in one place.</p>
        {family.length > 0 && (
          <label className="w-full text-sm font-medium text-foreground sm:w-auto">
            Records for
            <select
              value={memberId ?? ''}
              onChange={(e) => setParams(e.target.value ? { member: e.target.value } : {}, { replace: true })}
              className={`${SELECT_CLASS} mt-1 min-w-[220px]`}
            >
              <option value="">{user.name} (me)</option>
              {family.map((member) => (
                <option key={member.id} value={member.id}>{member.name} ({member.relation})</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <RecordsView person={{ patientId: user.id, familyMemberId: memberId }} />
    </div>
  );
}
