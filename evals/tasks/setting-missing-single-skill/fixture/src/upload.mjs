import { t } from './i18n.mjs';

export const MAX_MEGABYTES = 25;

/** The error a guest sees for a photo we cannot take, or null. */
export function uploadError(locale, photo) {
  if (photo.megabytes > MAX_MEGABYTES) return t(locale, 'upload.tooLarge', { limit: MAX_MEGABYTES });
  if (!/^image\//.test(photo.type)) return t(locale, 'upload.notAPhoto');
  return null;
}
