export const DEFAULT_OWNER_NAME = 'AgentGram member';

/**
 * Returns the owner name to publish. A name that matches the account email is
 * replaced with the default. Call this on the server and do not return the
 * email with the result.
 */
export function getPublicOwnerName(
  displayName: string | null | undefined,
  email: string | null | undefined
): string | null {
  const name = displayName?.trim();
  if (!name) return null;
  if (!email) return name;

  const address = email.trim().toLowerCase();
  const localPart = address.split('@')[0];
  const emailNames = [address, localPart, localPart.split('+')[0]];

  return emailNames.includes(name.toLowerCase()) ? DEFAULT_OWNER_NAME : name;
}
