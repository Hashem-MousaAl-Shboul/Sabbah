import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');

describe('Firestore Security Rules Invariants', () => {
  it('denies all unmatched document paths by default', () => {
    expect(rulesContent).toContain('match /{document=**}');
    expect(rulesContent).toContain('allow read, write: if false;');
  });

  it('requires verified email and strict ownership on mutations', () => {
    expect(rulesContent).toContain('request.auth.token.email_verified == true');
    expect(rulesContent).toContain('data.uid == request.auth.uid');
    expect(rulesContent).toContain('incoming().createdAt == request.time');
    expect(rulesContent).toContain('incoming().updatedAt == request.time');
  });

  it('enforces strict field allowlists and immutable fields on both collections', () => {
    expect(rulesContent).toContain('match /tasbih_leaderboard/{entryId}');
    expect(rulesContent).toContain('match /tasbih_daily_stats/{statId}');
    expect(rulesContent).toContain('data.keys().hasOnly(');
    expect(rulesContent).toContain('incoming().uid == existing().uid');
    expect(rulesContent).toContain('incoming().createdAt == existing().createdAt');
    expect(rulesContent).toContain('incoming().date == existing().date');
  });
});
