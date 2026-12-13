import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import {
  Calendar, CalendarX, Clock, FileText, History, Home, IndianRupee, LayoutDashboard,
  Megaphone, ReceiptIndianRupee, Settings, ShieldCheck, Star, Users,
} from 'lucide-react';

export interface NavItem {
  to: string;
  icon: ComponentType<LucideProps>;
  label: string;
  /** Page heading, when it differs from the menu label. */
  title?: string;
}

export const doctorNav: NavItem[] = [
  { to: '/doctor/dashboard', icon: Home, label: 'Dashboard' },
  { to: '/doctor/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/doctor/queue', icon: Clock, label: 'Queue', title: 'Patient Queue' },
  { to: '/doctor/prescriptions', icon: FileText, label: 'Prescriptions', title: 'E-Prescriptions' },
  { to: '/doctor/records', icon: Users, label: 'Records', title: 'Patient Records' },
  { to: '/doctor/billing', icon: ReceiptIndianRupee, label: 'Billing' },
  { to: '/doctor/earnings', icon: IndianRupee, label: 'Earnings' },
  { to: '/doctor/leave', icon: CalendarX, label: 'Leave', title: 'Leave Requests' },
  { to: '/doctor/reviews', icon: Star, label: 'Reviews' },
  { to: '/doctor/settings', icon: Settings, label: 'Settings' },
];

export const moderatorNav: NavItem[] = [
  { to: '/moderator/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/moderator/approvals', icon: ShieldCheck, label: 'Doctor Approvals' },
  { to: '/moderator/users', icon: Users, label: 'Users' },
  { to: '/moderator/appointments', icon: Calendar, label: 'Appointments' },
  { to: '/moderator/leave', icon: CalendarX, label: 'Leave Requests' },
  { to: '/moderator/billing', icon: ReceiptIndianRupee, label: 'Billing' },
  { to: '/moderator/announcements', icon: Megaphone, label: 'Announcements' },
  { to: '/moderator/activity', icon: History, label: 'Activity Log' },
];
