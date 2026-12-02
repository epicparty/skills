/** A new invite link to a workspace. */
export function createInvite(workspace, { now = Date.now() } = {}) {
  return { workspace, token: `${workspace}-${now.toString(36)}`, createdAt: now };
}

/** Whether an invite can still be accepted. */
export function canAccept(invite) {
  return Boolean(invite.token);
}
