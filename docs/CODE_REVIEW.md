# Code & Security Review Summary

## Scope Reviewed
- Client state & persistence (`src/hooks/useTasbihStore.tsx`, `src/utils/storage.ts`, `src/utils/rollback.ts`)
- Firebase initialization, Firestore sync, and security rules (`src/lib/firebase.ts`, `src/hooks/useTasbihLeaderboard.ts`, `src/hooks/useFirestoreDailyStats.ts`, `firestore.rules`, `security_spec.md`)
- Quran API, Qibla geodesic math, and offline Prayer Times (`src/utils/quranApi.ts`, `src/utils/qiblaUtils.ts`, `src/utils/prayerTimesCalculator.ts`)
- Error boundaries and global error handling (`src/components/ErrorBoundary.tsx`, `src/main.tsx`, `src/utils/observability.ts`)

## Verified Safeguards & Fixes Applied
1. **Strict Input Sanitization on Backup Restore**: Imported JSON backups in `useTasbihStore` now pass through `sanitizeDhikrList`, `sanitizeDailyStats`, and `sanitizeSettingsPartial` so invalid bounds or malformed entries cannot corrupt application state.
2. **Pre-Action Snapshot & Auto-Rollback**: Destructive operations (`resetSettings`, `resetAllData`, `deleteCustomDhikr`, `importBackupData`) capture a bounded versioned snapshot first, enabling one-tap rollback or automatic recovery if stored JSON is corrupted.
3. **PII-Redacted Observability**: `src/lib/firebase.ts` and `src/utils/observability.ts` redact email addresses and sensitive keys from error logs and events, and defer the Firebase connection check to browser contexts only.
4. **Non-Crashing Firestore Listener Error Handling**: `onSnapshot` error callbacks in `useTasbihLeaderboard` and `useFirestoreDailyStats` record structured observability events and surface clean UI error states without throwing uncaught exceptions inside async listeners.
5. **Email Verification Guard Before Writes**: Background Firestore sync checks `currentUser.emailVerified` before issuing writes, matching the `isVerifiedEmail()` enforcement in `firestore.rules`.
