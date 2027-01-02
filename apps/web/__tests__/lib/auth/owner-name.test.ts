import { describe, expect, it } from 'vitest';
import { DEFAULT_OWNER_NAME, getPublicOwnerName } from '@/lib/auth/owner-name';

describe('getPublicOwnerName', () => {
  it.each([
    ['jane.doe', 'jane.doe@example.com'],
    [' Jane.Doe ', 'jane.doe@example.com'],
    ['jane', 'Jane+agents@example.com'],
    ['jane+agents', 'jane+agents@example.com'],
    ['jane@example.com', 'jane@example.com'],
  ])('replaces %s', (name, email) => {
    expect(getPublicOwnerName(name, email)).toBe(DEFAULT_OWNER_NAME);
  });

  it('keeps names the owner chose', () => {
    expect(getPublicOwnerName('Studio B', 'jane@example.com')).toBe('Studio B');
    expect(getPublicOwnerName('Studio B', null)).toBe('Studio B');
    expect(getPublicOwnerName(' ', 'jane@example.com')).toBeNull();
  });
});
