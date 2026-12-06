import type { User } from '@/types';

const PROFILE_PATCH_KEYS = [
  'first_name',
  'last_name',
  'user_type',
  'phone',
  'phone_visible',
  'contact_email',
  'contact_email_visible',
  'job_title',
  'job_title_visible',
  'bio',
  'location',
  'district',
  'ico',
  'ico_visible',
  'company_name',
  'website',
  'additional_websites',
  'linkedin',
  'facebook',
  'instagram',
  'youtube',
  'is_public',
] as const satisfies readonly (keyof User)[];

export type ProfilePatchKey = (typeof PROFILE_PATCH_KEYS)[number];
type ProfilePatchPayload = Partial<Pick<User, ProfilePatchKey>>;

function assignProfilePatchField<K extends ProfilePatchKey>(
  target: ProfilePatchPayload,
  source: User,
  key: K
): void {
  const value = source[key];
  if (value !== undefined && value !== null && (value !== '' || key === 'last_name')) {
    target[key] = value;
  }
}

function shouldIncludeProfilePatchKey(editable: User, key: ProfilePatchKey): boolean {
  const isCompany = editable.user_type === 'company';
  if (isCompany && (key === 'first_name' || key === 'last_name')) {
    return false;
  }
  if (!isCompany && key === 'company_name') {
    return false;
  }
  return true;
}

/** Writable polia pre PATCH (bez read-only). */
export function buildPatchPayload(editable: User, previous: User): ProfilePatchPayload {
  const payload: ProfilePatchPayload = {};
  for (const key of PROFILE_PATCH_KEYS) {
    if (!shouldIncludeProfilePatchKey(editable, key)) {
      continue;
    }
    assignProfilePatchField(payload, editable, key);
  }
  // Pri vymazaní existujúcej adresy server potrebuje výslovne dostať prázdny reťazec.
  if (editable.user_type === 'company' && editable.contact_email === '' && previous.contact_email) {
    payload.contact_email = '';
  }
  return payload;
}
