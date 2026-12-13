import { publicRequest } from '@/utils/api';
import type { User } from '@/types/auth';

export type DemoRole = 'patient' | 'doctor' | 'moderator';

interface Demo {
  expiresAt: string;
  /** One person of each role, in the same private clinic. */
  logins: Record<DemoRole, { token: string; user: Omit<User, 'avatar'> }>;
}

const KEY = 'wellnest.demo';

export const DEMO_ROLES: { role: DemoRole; label: string }[] = [
  { role: 'patient', label: 'Patient' },
  { role: 'doctor', label: 'Doctor' },
  { role: 'moderator', label: 'Moderator' },
];

export const savedDemo = (): Demo | null => {
  try {
    const demo: Demo | null = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return demo && new Date(demo.expiresAt) > new Date() ? demo : null;
  } catch {
    return null;
  }
};

export const startDemo = async () => {
  const demo = await publicRequest<Demo>('/demo', {});
  localStorage.setItem(KEY, JSON.stringify(demo));
  return demo;
};

export const forgetDemo = () => localStorage.removeItem(KEY);
