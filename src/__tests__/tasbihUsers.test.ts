import { describe, expect, it } from 'vitest';
import {
  computeTotalTasbihParticipants,
  sanitizeLocalUserName,
} from '@/hooks/useTasbihUsers';

describe('Tasbih Users & Participants Count', () => {
  it('sanitizes user names safely and enforces max length', () => {
    expect(sanitizeLocalUserName('   أحمد   محمد  ')).toBe('أحمد محمد');
    expect(sanitizeLocalUserName('   ', 'مسبّح')).toBe('مسبّح');
    expect(sanitizeLocalUserName('a'.repeat(80)).length).toBe(40);
  });

  it('computes total Tasbih participants across device and cloud accurately without double counting', () => {
    // Offline / signed out with 1 default device user -> 1
    expect(
      computeTotalTasbihParticipants({
        deviceUsersCount: 1,
        cloudParticipantsCount: 0,
        isSignedIn: false,
      })
    ).toBe(1);

    // Offline with 3 added device users -> 3
    expect(
      computeTotalTasbihParticipants({
        deviceUsersCount: 3,
        cloudParticipantsCount: 0,
        isSignedIn: false,
      })
    ).toBe(3);

    // Signed in with 12 cloud participants and 1 device user -> 12
    expect(
      computeTotalTasbihParticipants({
        deviceUsersCount: 1,
        cloudParticipantsCount: 12,
        isSignedIn: true,
      })
    ).toBe(12);

    // Signed in with 12 cloud participants + 2 extra device users (total 3 local) -> 14
    expect(
      computeTotalTasbihParticipants({
        deviceUsersCount: 3,
        cloudParticipantsCount: 12,
        isSignedIn: true,
      })
    ).toBe(14);
  });
});
