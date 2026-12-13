import type { Prescription } from '@/utils/api';
import { clinicDay } from '@/utils/clinicTime';

const SOON_MS = 3 * 24 * 60 * 60 * 1000;

/** Still being taken. A course whose length can't be read doesn't count. */
export const isActive = ({ activeUntil }: Prescription) => activeUntil !== null && activeUntil >= clinicDay();

/** Active, with the last dose within three days. */
export const endsSoon = (prescription: Prescription) =>
  isActive(prescription) && prescription.activeUntil! <= clinicDay(new Date(Date.now() + SOON_MS));
