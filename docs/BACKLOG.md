# Engineering Backlog — Sabbah Islamic Tasbih

## Completed Milestones
- [x] **Tasbih Core & Counter Persistence**: Multi-dhikr list, daily streak, daily goal, tactile haptics, and sound feedback (`useTasbihStore.tsx`).
- [x] **Firestore Cloud Sync & Leaderboard**: Real-time daily stats visualization (`StatisticsPage.tsx`), leaderboard sync (`useTasbihLeaderboard.ts`), and strict security rules (`firestore.rules`, `security_spec.md`).
- [x] **Live Quran Ayah Tracking**: Verse-by-verse recitation audio streaming (`useQuranAudio.tsx`), live highlighting (`FullSurahDisplay.tsx`), auto-scroll & auto page-turn (`QuranReaderPage.tsx`), and mini-player progress (`QuranMiniPlayer.tsx`).
- [x] **Adhan, Qibla & Adhkar Offline Resilience**: Local astronomical prayer-times calculator (`prayerTimesCalculator.ts`) and Vincenty WGS84 Qibla bearing (`qiblaUtils.ts`).
- [x] **Code & Security Review**: Sanitized backup imports, non-throwing async Firestore error reporting, verified email guards on Firestore writes, and PII-redacted logging (`docs/CODE_REVIEW.md`).
- [x] **Observability Infrastructure**: Global error & unhandled-rejection listener, structured ring-buffer event collector, performance measurement helper, and ErrorBoundary telemetry (`src/utils/observability.ts`).
- [x] **Safe State Rollback**: Automatic pre-mutation state snapshots (`sabbah_rollback_snapshots_v1`), automatic recovery from corrupted local storage, user-accessible rollback action in Settings, and release rollback runbook (`src/utils/rollback.ts`, `docs/ROLLBACK_RUNBOOK.md`).
- [x] **Automated Tests & CI/CD**: Vitest unit/integration suite (`src/__tests__/`) + GitHub Actions CI/CD workflow (`.github/workflows/ci.yml`).

## Upcoming Backlog
- [ ] **Offline Audio Pack Pre-Caching**: Optional Service Worker / Cache Storage pre-download for favorite Surahs.
- [ ] **Firestore Emulator Integration Job**: Add Java-backed Firebase Emulator rules test step into CI when emulator image is cached.
- [ ] **Accessibility Contrast Audit**: Automated axe-core pass across Light, Dark, and Golden themes.
