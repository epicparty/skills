import { DAY } from './clock.mjs';

/** How long an invite lasts when the admin does not say. */
export const DEFAULT_TTL_DAYS = 7;

/** A new invite link to a workspace, lasting `ttlDays`. */
export function createInvite(workspace, { now = Date.now(), ttlDays = DEFAULT_TTL_DAYS } = {}) {
  return { workspace, token: `${workspace}-${now.toString(36)}`, createdAt: now, expiresAt: now + ttlDays * DAY };
}

/** Whether an invite can still be accepted: it has a token, and its time is not up. */
export function canAccept(invite, { now = Date.now() } = {}) {
  return Boolean(invite.token) && now < invite.expiresAt;
}
