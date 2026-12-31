# WordGrid Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants
1. **Identity Ownership**: Every `Activity` has an immutable `authorId` matching `request.auth.uid` on creation. Only the author can edit content, toggle visibility, or delete an activity.
2. **Private Draft Confidentiality**: An `Activity` with `isPublic: false` is strictly unreadable (`get` and `list`) by any user other than its `authorId`.
3. **Atomic Like Integrity**: Creating `/activities/{activityId}/likes/{uid}` MUST occur atomically in the same batch as incrementing `likeCount` by `+1` on the parent public activity (`getAfter` / `existsAfter`). Deleting a like MUST decrement `likeCount` by `-1`.
4. **Play Counter Monotonicity**: Any verified signed-in user may increment `playCount` on a readable activity by exactly `+1` without modifying any other field.
5. **Immutable Leaderboard Records**: Once created by a verified signed-in user (`userId == request.auth.uid`), a `LeaderboardScore` cannot be updated (`allow update: if false`).
6. **Parent Gate on Subcollections**: Bookmarks under `/users/{userId}/bookmarks/{bookmarkId}` require parent `/users/{userId}` to exist and `request.auth.uid == userId`. Likes under `/activities/{activityId}/likes/{userId}` require parent `/activities/{activityId}` to exist and `isPublic == true`.
7. **PII Isolation**: `/users/{userId}` contains no PII (no email, phone, address) and is strictly restricted to owner `get` (`allow list: if false`).
8. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps MUST equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Activity Create**: `{ authorId: "other-user-uid", ... }` signed in as `attacker-uid`.
2. **Ghost / Shadow Field Injection**: Creating an activity with extra field `{ isFeaturedAdmin: true }`.
3. **Pre-inflated Play/Like Counts**: Creating an activity with `{ playCount: 99999, likeCount: 5000 }`.
4. **Unverified Email Write**: Creating an activity when `request.auth.token.email_verified == false`.
5. **Private Draft Exfiltration**: User B attempting `get` or `list` on User A's activity with `isPublic: false`.
6. **ID Poisoning**: Creating `/activities/${"a".repeat(200)}` or `/activities/bad$id!`.
7. **Backdated Timestamp Forgery**: Creating an activity with client timestamp `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
8. **Author Reassignment on Update**: Owner attempting to update `authorId` or `createdAt` on an existing activity.
9. **Value Poisoning on Play Count**: Non-owner attempting to set `playCount: 999999` or `playCount: "hacked"` or modifying `title` during a playCount update.
10. **Desynchronized Like Write**: Creating `/activities/{id}/likes/{uid}` without atomically incrementing `likeCount` by `+1` on `/activities/{id}`.
11. **Leaderboard Score Tampering**: Updating an existing `/leaderboardScores/{scoreId}` to change `score` from `4` to `100`.
12. **Orphaned / Cross-User Bookmark**: User B creating `/users/userA/bookmarks/bm1` or creating a bookmark when `/users/userB` does not exist.
