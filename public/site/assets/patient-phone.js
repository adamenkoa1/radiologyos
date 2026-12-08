// Canonical phone format shared by the booking form and CRM storage.
// Empty is optional for staff; null means an invalid number.
export function normalizePhone(value) {
  if (value === undefined || value === null || value === '') return '';
  let digits = String(value).replace(/[\s()+-]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  if (/^0\d{9}$/.test(digits)) digits = '38' + digits;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}
