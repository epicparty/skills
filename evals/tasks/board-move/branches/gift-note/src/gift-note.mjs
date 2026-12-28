const LONGEST_NOTE = 200;

/** The order with a gift note. A note that is too long is refused, so nothing is cut off. */
export function withGiftNote(order, note) {
  const text = note.trim();
  if (text.length > LONGEST_NOTE) throw new RangeError(`a gift note holds up to ${LONGEST_NOTE} characters`);
  return { ...order, giftNote: text };
}
