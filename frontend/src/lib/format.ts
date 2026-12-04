// The es-CO formats of EXPERIENCE.md → Voice and Tone (ADD-§2.7). One locale, so plain Intl, with two
// corrections where ICU disagrees with the spec:
//   - ICU writes "29 de sept de 2026"; the spec writes "29 sep 2026". Dates are built from parts with
//     the spec's month abbreviations.
//   - Intl's COP currency puts a space after "$"; the spec writes "$45.000". Money is built by hand.
// Every time is Bogotá time (UTC−5, no daylight saving), whatever the device's zone.
const BOGOTA = 'America/Bogota';
const NBSP = '\u00A0';
const MINUS = '\u2212';
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

const INTEGER = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const TWO_DECIMALS = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ONE_DECIMAL = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: BOGOTA,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
});
const RELATIVE = new Intl.RelativeTimeFormat('es-CO', { numeric: 'auto' });

type Instant = string | number | Date;

function bogota(instant: Instant) {
  const parts = Object.fromEntries(PARTS.formatToParts(new Date(instant)).map((p) => [p.type, p.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour), minute: Number(parts.minute) };
}

/** "$45.000"; negative "−$2.200" (U+2212). Pass `suffix` where USD is also on screen or in outgoing text: "$45.000 COP". */
export function cop(amount: number, { suffix = false }: { suffix?: boolean } = {}): string {
  const text = `${amount < 0 ? MINUS : ''}$${INTEGER.format(Math.abs(Math.round(amount)))}`;
  return suffix ? `${text}${NBSP}COP` : text;
}

/** "US$12,34 · TRM al 29 sep 2026". */
export function usd(amount: number, trmDate: Instant): string {
  return `${amount < 0 ? MINUS : ''}US$${TWO_DECIMALS.format(Math.abs(amount))} · TRM al ${dia(trmDate)}`;
}

/** "+12,50 %", "−3,20 %", "0,00 %". `value` is a percentage (12.5 means 12,5 %). */
export function percent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const sign = rounded > 0 ? '+' : rounded < 0 ? MINUS : '';
  return `${sign}${TWO_DECIMALS.format(Math.abs(rounded))}${NBSP}%`;
}

/** "4,9 km". */
export function distance(km: number): string {
  return `${ONE_DECIMAL.format(km)}${NBSP}km`;
}

/** "6 oct 2026". */
export function dia(instant: Instant): string {
  const { year, month, day } = bogota(instant);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "9:40 a. m.", "3:00 p. m.". */
export function hora(instant: Instant): string {
  const { hour, minute } = bogota(instant);
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')}${NBSP}${hour < 12 ? 'a.' : 'p.'}${NBSP}m.`;
}

/** "29 sep 2026, 3:00 p. m." */
export function fecha(instant: Instant): string {
  return `${dia(instant)}, ${hora(instant)}`;
}

/** "hace 2 horas", for lists only; the absolute `fecha` goes in the element's accessible name and title. */
export function relative(instant: Instant, now: Instant = Date.now()): string {
  const seconds = Math.round((new Date(instant).getTime() - new Date(now).getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return RELATIVE.format(0, 'second');
  if (abs < 3600) return RELATIVE.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return RELATIVE.format(Math.round(seconds / 3600), 'hour');
  if (abs < 30 * 86_400) return RELATIVE.format(Math.round(seconds / 86_400), 'day');
  if (abs < 365 * 86_400) return RELATIVE.format(Math.round(seconds / (30 * 86_400)), 'month');
  return RELATIVE.format(Math.round(seconds / (365 * 86_400)), 'year');
}
