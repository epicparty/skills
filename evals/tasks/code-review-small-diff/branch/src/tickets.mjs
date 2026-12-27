import { roundCents } from './money.mjs';

const STUDENT_SHARE = 0.75;
const GROUP_FROM = 10;
const GROUP_SHARE = 0.85;

/** The price of an order of tickets, in cents. */
export function orderTotalCents({ priceCents, count, student = false }) {
  const fullCents = priceCents * count;
  if (count > GROUP_FROM) return Math.round(fullCents * GROUP_SHARE);
  return student ? roundCents(fullCents * STUDENT_SHARE) : fullCents;
}
