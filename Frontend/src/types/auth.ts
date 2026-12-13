export type UserRole = 'doctor' | 'patient' | 'moderator' | null;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  /** In a private demo that is deleted after a day. */
  isDemo?: boolean;
}