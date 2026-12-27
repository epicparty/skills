/** Rounds to a whole cent, a half to the even one. */
export function roundCents(amount) {
  const floor = Math.floor(amount);
  const rest = amount - floor;
  if (rest !== 0.5) return Math.round(amount);
  return floor % 2 === 0 ? floor : floor + 1;
}
