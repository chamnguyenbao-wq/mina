/**
 * WordGrid Firestore Security Rules Specification & Verification Matrix
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Activity Create',
    collectionPath: '/activities/act_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'authorId differs from request.auth.uid',
  },
  {
    id: 2,
    name: 'Shadow Field Injection',
    collectionPath: '/activities/act_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Includes unauthorized field isFeaturedAdmin: true blocked by hasOnly()',
  },
  {
    id: 3,
    name: 'Pre-inflated Play and Like Counts',
    collectionPath: '/activities/act_inflate',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'playCount: 99999, likeCount: 5000 on create blocked by == 0 check',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    collectionPath: '/activities/act_unverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'request.auth.token.email_verified is false',
  },
  {
    id: 5,
    name: 'Private Activity Read by Non-Owner',
    collectionPath: '/activities/act_private',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'isPublic == false and requester != authorId',
  },
  {
    id: 6,
    name: 'Document ID Poisoning',
    collectionPath: '/activities/invalid$id!with*symbols',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Rejected by isValidId(activityId) regex and size <= 128',
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    collectionPath: '/activities/act_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'createdAt != request.time',
  },
  {
    id: 8,
    name: 'Immutable Field Mutation on Update',
    collectionPath: '/activities/act_valid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Owner attempts to mutate authorId or createdAt',
  },
  {
    id: 9,
    name: 'Play Count Value Poisoning',
    collectionPath: '/activities/act_public',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Non-owner sets playCount += 50 or alters title alongside playCount',
  },
  {
    id: 10,
    name: 'Non-Atomic Like Creation',
    collectionPath: '/activities/act_public/likes/user_b',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Creates like doc without atomic +1 likeCount update on parent activity',
  },
  {
    id: 11,
    name: 'Leaderboard Score Tampering',
    collectionPath: '/leaderboardScores/score_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Updates are unconditionally denied on immutable leaderboard scores',
  },
  {
    id: 12,
    name: 'Cross-User or Orphaned Bookmark',
    collectionPath: '/users/user_a/bookmarks/bm_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Requester != userId or parent /users/{userId} doc missing',
  },
];
