import { useEffect, useState } from 'react';
import { RecordsView } from '@/components/shared/RecordsView';
import { Toolbar } from '@/components/shared/Toolbar';
import { NativeSelect } from '@/components/ui/native-select';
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
    <div className="space-y-6">
      <Toolbar
        actions={family.length > 0 && (
          <label className="flex w-full items-center gap-2.5 whitespace-nowrap text-sm font-medium sm:w-auto">
            Records for
            <NativeSelect
              value={memberId ?? ''}
              onChange={(e) => setParams(e.target.value ? { member: e.target.value } : {}, { replace: true })}
              className="sm:w-56"
            >
              <option value="">{user.name} (me)</option>
              {family.map((member) => (
                <option key={member.id} value={member.id}>{member.name} ({member.relation})</option>
              ))}
            </NativeSelect>
          </label>
        )}
      >
        <p className="text-sm text-muted-foreground">Visits, prescriptions and documents in one place.</p>
      </Toolbar>
      <RecordsView person={{ patientId: user.id, familyMemberId: memberId }} />
    </div>
  );
}
