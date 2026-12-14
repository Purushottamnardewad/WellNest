import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import {
  Bell, Calendar, CalendarX, Clock, FileText, FolderHeart, History, Home, IndianRupee, LayoutDashboard,
  Megaphone, ReceiptIndianRupee, Pill, Settings, ShieldCheck, Star, Stethoscope, UserRound, Users,
} from 'lucide-react';

export interface NavItem {
  to: string;
  icon: ComponentType<LucideProps>;
  label: string;
  /** Page heading, when it differs from the menu label. */
  title?: string;
  /** Small label above the first link of a group. */
  group?: string;
}

export const doctorNav: NavItem[] = [
  { to: '/doctor/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/doctor/queue', icon: Clock, label: 'Queue', title: 'Patient Queue', group: 'Today' },
  { to: '/doctor/appointments', icon: Calendar, label: 'Appointments', group: 'Today' },
  { to: '/doctor/prescriptions', icon: FileText, label: 'Prescriptions', title: 'E-Prescriptions', group: 'Clinical' },
  { to: '/doctor/records', icon: Users, label: 'Records', title: 'Patient Records', group: 'Clinical' },
  { to: '/doctor/billing', icon: ReceiptIndianRupee, label: 'Billing', group: 'Practice' },
  { to: '/doctor/earnings', icon: IndianRupee, label: 'Earnings', group: 'Practice' },
  { to: '/doctor/leave', icon: CalendarX, label: 'Leave', title: 'Leave Requests', group: 'Practice' },
  { to: '/doctor/reviews', icon: Star, label: 'Reviews', group: 'Practice' },
  { to: '/doctor/settings', icon: Settings, label: 'Settings', group: 'Practice' },
];

export const moderatorNav: NavItem[] = [
  { to: '/moderator/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/moderator/approvals', icon: ShieldCheck, label: 'Doctor Approvals', group: 'Review' },
  { to: '/moderator/leave', icon: CalendarX, label: 'Leave Requests', group: 'Review' },
  { to: '/moderator/users', icon: Users, label: 'Users', group: 'Manage' },
  { to: '/moderator/appointments', icon: Calendar, label: 'Appointments', group: 'Manage' },
  { to: '/moderator/billing', icon: ReceiptIndianRupee, label: 'Billing', group: 'Manage' },
  { to: '/moderator/announcements', icon: Megaphone, label: 'Announcements', group: 'Clinic' },
  { to: '/moderator/activity', icon: History, label: 'Activity Log', group: 'Clinic' },
];

export const patientNav: NavItem[] = [
  { to: '/patient/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/patient/doctors', icon: Stethoscope, label: 'Find a Doctor', group: 'Care' },
  { to: '/patient/appointments', icon: Calendar, label: 'Appointments', group: 'Care' },
  { to: '/patient/queue', icon: Clock, label: 'Queue', title: 'Queue Status', group: 'Care' },
  { to: '/patient/prescriptions', icon: Pill, label: 'Prescriptions', group: 'Health' },
  { to: '/patient/records', icon: FolderHeart, label: 'Records', title: 'Medical Records', group: 'Health' },
  { to: '/patient/reminders', icon: Bell, label: 'Reminders', group: 'Health' },
  { to: '/patient/bills', icon: ReceiptIndianRupee, label: 'Bills', title: 'Bills and Payments', group: 'Account' },
  { to: '/patient/family', icon: Users, label: 'Family', title: 'Family Members', group: 'Account' },
  { to: '/patient/profile', icon: UserRound, label: 'Profile', title: 'My Profile', group: 'Account' },
];
