# Rollback Runbook

## 1. Client State Rollback (Automatic & User-Triggered)
- **Pre-Mutation Snapshots**: Before `importBackupData`, `resetSettings`, `resetAllData`, or `deleteCustomDhikr`, `captureRollbackSnapshot()` stores up to 5 validated checkpoints in `sabbah_rollback_snapshots_v1`.
- **Automatic Corruption Recovery**: `loadJsonWithRollback()` validates `tasbih_dhikr_list` and `tasbih_daily_stats` on boot; if primary storage fails JSON parsing or schema checks, it restores the latest valid snapshot automatically and records a `rollback` observability event.
- **Manual User Rollback**: From **الإعدادات -> إدارة البيانات -> التراجع عن آخر تعديل**, users can pop and restore the latest saved snapshot cleanly.

## 2. Application Release Rollback (CI/CD)
1. Identify the failing commit or tag from the GitHub Actions run.
2. Revert the commit on `main` (`git revert <commit-sha>`) or re-deploy the previous verified `dist-production` build artifact.
3. Verify `npm run lint && npm run test && npm run build` passes on the rollback branch before publishing.

## 3. Firestore Security Rules Rollback
1. Keep `firestore.rules` and `security_spec.md` versioned together in Git.
2. To roll back rules to a previous known-good revision:
   - Restore the prior `firestore.rules` commit (`git checkout <good-sha> -- firestore.rules`).
   - Run ESLint rules verification (`npm run lint`) and rule invariant tests (`npm run test`).
   - Re-deploy `firestore.rules` via Firebase CLI or the platform rules deployment action.
