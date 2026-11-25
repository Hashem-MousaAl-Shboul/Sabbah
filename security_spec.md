# Security Specification — Tasbih Leaderboard & Daily Stats

## 1. Data Invariants
1. Every document in `/tasbih_leaderboard/{entryId}` MUST use `entryId == request.auth.uid` and contain `uid == request.auth.uid`.
2. Every document in `/tasbih_daily_stats/{statId}` MUST use `statId == request.auth.uid + '_' + date` and contain `uid == request.auth.uid`.
3. Documents MUST NOT contain PII (`email`, `phone`, `address`).
4. All numeric counters MUST be integers within strict bounds (`totalCount` 0..10,000,000; `todayCount`/`count` 0..500,000; `dhikrCompleted` 0..10,000; `streak` 0..36,500).
5. `todayDate` and `date` MUST strictly match `YYYY-MM-DD`.
6. `createdAt` and `updatedAt` MUST equal `request.time` on creation; `createdAt`, `uid`, and `date` are immutable on update, and `updatedAt` MUST equal `request.time`.
7. Unverified emails (`email_verified != true`) and unauthenticated callers are denied all writes.
8. List queries MUST explicitly validate `resource.data.isPublic == true` (leaderboard) or `resource.data.uid == request.auth.uid` (daily stats).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/tasbih_leaderboard/user123` or `/tasbih_daily_stats/user123_2026-11-24`.
2. Identity spoofing: signed-in user `uid_A` creating `/tasbih_leaderboard/uid_B`, `/tasbih_daily_stats/uid_B_2026-11-24`, or setting `uid: "uid_B"`.
3. Unverified email (`email_verified: false`) writing to either collection.
4. Shadow/ghost field injection (`isAdmin: true`, `email: "a@b.com"`) on create or update.
5. Oversized `displayName` (> 40 chars) or empty `displayName` (`""`).
6. Negative or out-of-bounds `totalCount` / `count` / `dhikrCompleted` (`-5`, `999999999`, or float `12.5`).
7. Invalid `todayDate` or `date` format (`"2026/11/24"` or 2KB string) or mismatched `statId` date suffix.
8. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`.
9. Mutating immutable `createdAt`, `uid`, or `date` during update.
10. Document ID poisoning (`entryId` or `statId` > 128 chars or containing invalid characters).
11. Unscoped `list` query scraping another user's `/tasbih_daily_stats` records.
12. Deleting another participant's leaderboard document or daily stat record (`uid != request.auth.uid`).
