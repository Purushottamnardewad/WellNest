export type UserRole = 'doctor' | 'patient' | 'moderator' | null;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
}