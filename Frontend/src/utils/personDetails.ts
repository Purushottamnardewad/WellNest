export interface PersonDetails {
  name: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  allergies: string;
}

export const EMPTY_PERSON: PersonDetails = {
  name: '', phone: '', dateOfBirth: '', gender: '', bloodGroup: '', allergies: '',
};

/** Fills the form from saved details, where missing values are null. */
export const toPersonDetails = (saved: { [K in keyof PersonDetails]?: string | null }): PersonDetails => ({
  name: saved.name ?? '',
  phone: saved.phone ?? '',
  dateOfBirth: saved.dateOfBirth ?? '',
  gender: saved.gender ?? '',
  bloodGroup: saved.bloodGroup ?? '',
  allergies: saved.allergies ?? '',
});
