import { roundCents } from './money.mjs';

const STUDENT_SHARE = 0.75;

/** The price of an order of tickets, in cents. */
export function orderTotalCents({ priceCents, count, student = false }) {
  const fullCents = priceCents * count;
  return student ? roundCents(fullCents * STUDENT_SHARE) : fullCents;
}
